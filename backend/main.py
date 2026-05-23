import asyncio
import json
import logging
import os
from datetime import datetime, timezone
from typing import Optional
import httpx
import websockets
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ── in-memory state ────────────────────────────────────────────────────────────
live_trades: list[dict] = []
live_markets: list[dict] = []
wallet_stats: dict[str, dict] = {}
connected_clients: list[WebSocket] = []
ws_connected = False
api_ok = False
MAX_TRADES = 200

GAMMA_API  = "https://gamma-api.polymarket.com"
CLOB_API   = "https://clob.polymarket.com"
CLOB_WS    = "wss://ws-subscriptions-clob.polymarket.com/ws/market"

WHALE_THRESHOLD = 500   # USD – orders above this are flagged


# ── lifespan ───────────────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    task1 = asyncio.create_task(poll_markets_loop())
    task2 = asyncio.create_task(ws_relay_loop())
    yield
    task1.cancel()
    task2.cancel()


app = FastAPI(title="Polymarket Whale Tracker", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── helpers ────────────────────────────────────────────────────────────────────
def hours_until(end_date_str: str) -> Optional[float]:
    try:
        if end_date_str.endswith("Z"):
            end_date_str = end_date_str[:-1] + "+00:00"
        end = datetime.fromisoformat(end_date_str)
        if end.tzinfo is None:
            end = end.replace(tzinfo=timezone.utc)
        delta = (end - datetime.now(timezone.utc)).total_seconds() / 3600
        return round(delta, 2)
    except Exception:
        return None


def signal_level(amount: float, hours: Optional[float], repeat: bool = False) -> str:
    if amount >= 5000 or (repeat and hours is not None and hours <= 1):
        return "URGENT"
    if amount >= 2000 or (hours is not None and hours <= 1):
        return "ALERT"
    return "WATCH"


def classify_trade(trade: dict, market: Optional[dict]) -> dict:
    amount = float(trade.get("size", 0)) * float(trade.get("price", 0))
    hours = hours_until(market["end_date_iso"]) if market else None
    wallet = trade.get("maker_address") or trade.get("taker_address") or "unknown"

    stats = wallet_stats.setdefault(wallet, {"wins": 0, "total": 0, "volume": 0.0, "trades": []})
    stats["volume"] = round(stats["volume"] + amount, 2)
    stats["total"] += 1

    recent = [t for t in stats["trades"] if t.get("market_id") == trade.get("market_id")]
    repeat = len(recent) >= 2

    return {
        "id": trade.get("id", ""),
        "market_id": trade.get("market_id", ""),
        "market_title": market["title"] if market else "Unknown Market",
        "side": trade.get("side", "UNKNOWN"),
        "size": float(trade.get("size", 0)),
        "price": float(trade.get("price", 0)),
        "amount_usd": round(amount, 2),
        "wallet": wallet,
        "wallet_volume": stats["volume"],
        "signal": signal_level(amount, hours, repeat),
        "hours_left": hours,
        "timestamp": trade.get("timestamp") or datetime.now(timezone.utc).isoformat(),
        "is_whale": amount >= WHALE_THRESHOLD,
    }


async def broadcast(data: dict):
    dead = []
    for ws in connected_clients:
        try:
            await ws.send_text(json.dumps(data))
        except Exception:
            dead.append(ws)
    for ws in dead:
        connected_clients.remove(ws)


# ── market polling ─────────────────────────────────────────────────────────────
async def fetch_expiring_markets(client: httpx.AsyncClient) -> list[dict]:
    results = []
    try:
        r = await client.get(
            f"{GAMMA_API}/markets",
            params={"active": "true", "closed": "false", "limit": 200},
            timeout=15,
        )
        r.raise_for_status()
        data = r.json()
        markets = data if isinstance(data, list) else data.get("data", [])

        now = datetime.now(timezone.utc)
        for m in markets:
            end_str = m.get("endDate") or m.get("end_date")
            if not end_str:
                continue
            h = hours_until(end_str)
            if h is None or h < 0 or h > 24:
                continue
            results.append({
                "id": m.get("id") or m.get("conditionId", ""),
                "title": m.get("question") or m.get("title", "Untitled"),
                "end_date_iso": end_str,
                "hours_left": h,
                "volume": float(m.get("volume") or m.get("volumeNum") or 0),
                "liquidity": float(m.get("liquidity") or m.get("liquidityNum") or 0),
                "outcomes": m.get("outcomes", ["YES", "NO"]),
            })

        results.sort(key=lambda x: x["hours_left"])
        logger.info(f"Fetched {len(results)} expiring markets")
    except Exception as e:
        logger.warning(f"Market fetch error: {e}")
    return results


async def poll_markets_loop():
    global live_markets, api_ok
    async with httpx.AsyncClient() as client:
        while True:
            markets = await fetch_expiring_markets(client)
            if markets:
                live_markets = markets
                api_ok = True
                await broadcast({"type": "markets_update", "data": markets})
            else:
                api_ok = False
            await asyncio.sleep(60)


# ── CLOB WebSocket relay ───────────────────────────────────────────────────────
async def ws_relay_loop():
    global ws_connected
    while True:
        try:
            await _run_ws()
        except Exception as e:
            logger.warning(f"WS relay error, reconnecting in 10s: {e}")
        finally:
            ws_connected = False
        await asyncio.sleep(10)


async def _run_ws():
    global ws_connected
    # Subscribe to a broad trade feed
    async with websockets.connect(CLOB_WS, ping_interval=20, ping_timeout=30) as ws:
        subscribe_msg = json.dumps({"type": "subscribe", "channel": "market_trades"})
        await ws.send(subscribe_msg)
        ws_connected = True
        logger.info("Connected to Polymarket WS")

        async for raw in ws:
            try:
                msg = json.loads(raw)
                if msg.get("type") != "trade":
                    continue
                trade_data = msg.get("data", {})
                market_id = trade_data.get("market_id", "")
                market = next((m for m in live_markets if m["id"] == market_id), None)
                amount = float(trade_data.get("size", 0)) * float(trade_data.get("price", 0))
                if amount < WHALE_THRESHOLD:
                    continue
                enriched = classify_trade(trade_data, market)
                live_trades.insert(0, enriched)
                if len(live_trades) > MAX_TRADES:
                    live_trades.pop()
                await broadcast({"type": "new_trade", "data": enriched})
            except Exception as e:
                logger.debug(f"WS parse error: {e}")


# ── REST endpoints ─────────────────────────────────────────────────────────────
@app.get("/api/status")
async def status():
    return {
        "api_ok": api_ok,
        "ws_connected": ws_connected,
        "markets_count": len(live_markets),
        "trades_count": len(live_trades),
        "utc": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/api/markets")
async def get_markets(hours: float = 24):
    filtered = [m for m in live_markets if m["hours_left"] <= hours]
    return {"data": filtered, "count": len(filtered)}


@app.get("/api/final-hour")
async def final_hour():
    filtered = [m for m in live_markets if m["hours_left"] <= 1]
    trades = [t for t in live_trades if t.get("hours_left") is not None and t["hours_left"] <= 1]
    return {"markets": filtered, "trades": trades}


@app.get("/api/trades")
async def get_trades(whale_only: bool = False, limit: int = 50):
    data = live_trades[:limit]
    if whale_only:
        data = [t for t in data if t.get("is_whale")]
    return {"data": data, "count": len(data)}


@app.get("/api/wallet/{address}")
async def get_wallet(address: str):
    stats = wallet_stats.get(address)
    if not stats:
        return {"error": "Wallet not seen yet", "address": address}
    win_rate = round(stats["wins"] / stats["total"] * 100, 1) if stats["total"] else 0
    return {
        "address": address,
        "volume": stats["volume"],
        "trades": stats["total"],
        "win_rate": win_rate,
    }


@app.get("/api/leaderboard")
async def leaderboard():
    rows = []
    for addr, s in wallet_stats.items():
        win_rate = round(s["wins"] / s["total"] * 100, 1) if s["total"] else 0
        rows.append({
            "address": addr,
            "volume": s["volume"],
            "trades": s["total"],
            "win_rate": win_rate,
        })
    rows.sort(key=lambda x: x["volume"], reverse=True)
    return {"data": rows[:50]}


# ── frontend WS endpoint ───────────────────────────────────────────────────────
@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    await ws.accept()
    connected_clients.append(ws)
    try:
        # Send current state on connect
        await ws.send_text(json.dumps({"type": "init", "markets": live_markets, "trades": live_trades[:50]}))
        while True:
            await ws.receive_text()   # keep alive
    except WebSocketDisconnect:
        pass
    finally:
        if ws in connected_clients:
            connected_clients.remove(ws)

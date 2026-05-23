# PolyWhale — Polymarket Smart Money Tracker

A real-time dashboard tracking whale trades in Polymarket markets expiring within 24 hours.

**All data is live from Polymarket's public APIs. No mock data.**

---

## Architecture

```
Browser (Next.js)
  └→ Your FastAPI Backend (Railway/Render)
       ├→ Polymarket Gamma API   (market list)
       ├→ Polymarket CLOB API    (trade data)
       └→ Polymarket WebSocket   (live stream)
```

The frontend **never** calls Polymarket directly (they block browsers). Everything goes through your backend.

---

## Whale Detection Thresholds

| Signal | Conditions |
|--------|-----------|
| WATCH  | Trade ≥ $500 |
| ALERT  | Trade ≥ $2,000 **or** market < 1h left |
| URGENT | Trade ≥ $5,000 **or** repeated buys + < 1h left |

Adjust `WHALE_THRESHOLD` in `backend/main.py` (default: $500).

---

## Local Development

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
uvicorn main:app --reload --port 8000
```

Test it: http://localhost:8000/api/markets

### Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
# .env.local: NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
npm run dev
```

Open: http://localhost:3000

---

## Deploy Backend → Railway (free)

1. Go to https://railway.app → New Project → Deploy from GitHub
2. Select your repo, set **root directory** to `backend/`
3. Railway auto-detects the `Procfile` and installs `requirements.txt`
4. Copy the deployed URL (e.g. `https://polywhale-backend.up.railway.app`)

**No env vars needed** — Polymarket APIs are public and unauthenticated.

### Alternative: Render (free)

1. https://render.com → New Web Service → Connect repo
2. Root dir: `backend/`
3. Build command: `pip install -r requirements.txt`
4. Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`

---

## Deploy Frontend → Vercel (free)

1. https://vercel.com → New Project → Import repo
2. Set **root directory** to `frontend/`
3. Add environment variable:
   ```
   NEXT_PUBLIC_BACKEND_URL=https://your-backend.up.railway.app
   ```
4. Deploy

---

## Pages

| Page | URL | Description |
|------|-----|-------------|
| Whale Feed | `/` | Live stream of all whale trades |
| Final Hour | `/final-hour` | Markets expiring < 1h, < 3h, whale trades |
| Wallets | `/leaderboard` | Top wallets by volume |

---

## Notes

- The backend polls markets every 60 seconds
- WebSocket auto-reconnects if the Polymarket connection drops
- Only trades ≥ `WHALE_THRESHOLD` USD reach the frontend
- No API keys required — all Polymarket data is public
- Session-only: wallet stats reset when backend restarts (no database needed)

---

## File Structure

```
polymarket-whale-tracker/
├── backend/
│   ├── main.py              # FastAPI + WebSocket relay + market polling
│   ├── requirements.txt
│   ├── Procfile             # Railway/Render start command
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── app/
    │   │   ├── layout.tsx        # Nav + status bar
    │   │   ├── globals.css       # Terminal aesthetic
    │   │   ├── page.tsx          # Whale Feed
    │   │   ├── final-hour/page.tsx
    │   │   └── leaderboard/page.tsx
    │   ├── components/
    │   │   ├── TradeRow.tsx
    │   │   ├── MarketCard.tsx
    │   │   ├── SignalBadge.tsx
    │   │   ├── Countdown.tsx
    │   │   └── EmptyState.tsx
    │   └── lib/
    │       ├── types.ts
    │       └── useWhaleFeed.ts   # WebSocket hook
    ├── package.json
    ├── tailwind.config.js
    └── .env.example
```

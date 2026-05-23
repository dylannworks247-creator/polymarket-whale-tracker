import { Trade } from "@/lib/types"
import { SignalBadge } from "./SignalBadge"
import { Countdown } from "./Countdown"

function short(addr: string) {
  if (!addr || addr === "unknown") return "unknown"
  return addr.slice(0, 6) + "…" + addr.slice(-4)
}

function fmtUSD(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`
  if (n >= 1_000)     return `$${(n / 1_000).toFixed(1)}K`
  return `$${n.toFixed(0)}`
}

export function TradeRow({ trade }: { trade: Trade }) {
  const isBuy  = trade.side?.toUpperCase() === "BUY"
  const sideColor = isBuy ? "var(--green)" : "var(--red)"

  return (
    <div
      className="trade-row grid gap-2 px-3 py-2 border-b text-xs hover:bg-white/5 transition-colors"
      style={{ borderColor: "var(--border)", gridTemplateColumns: "1fr 2.5fr 60px 60px 80px 80px 70px 90px" }}
    >
      {/* signal */}
      <SignalBadge level={trade.signal} />

      {/* market title */}
      <span className="truncate" style={{ color: "var(--text)" }} title={trade.market_title}>
        {trade.market_title}
      </span>

      {/* side */}
      <span className="font-display font-bold" style={{ color: sideColor }}>
        {trade.side}
      </span>

      {/* price */}
      <span style={{ color: "var(--text)" }}>
        {(trade.price * 100).toFixed(0)}¢
      </span>

      {/* amount */}
      <span className="font-display" style={{ color: trade.amount_usd >= 2000 ? "var(--amber)" : "var(--text)" }}>
        {fmtUSD(trade.amount_usd)}
      </span>

      {/* wallet */}
      <span style={{ color: "var(--accent)" }} className="font-mono" title={trade.wallet}>
        {short(trade.wallet)}
      </span>

      {/* wallet vol */}
      <span style={{ color: "var(--muted)" }}>{fmtUSD(trade.wallet_volume)}</span>

      {/* countdown */}
      {trade.hours_left !== null
        ? <Countdown hours={trade.hours_left} />
        : <span style={{ color: "var(--muted)" }}>—</span>
      }
    </div>
  )
}

export function TradeTableHeader() {
  return (
    <div
      className="grid gap-2 px-3 py-1 text-xs font-display tracking-wider"
      style={{
        gridTemplateColumns: "1fr 2.5fr 60px 60px 80px 80px 70px 90px",
        color: "var(--muted)",
        borderBottom: "1px solid var(--border)",
      }}
    >
      <span>SIGNAL</span>
      <span>MARKET</span>
      <span>SIDE</span>
      <span>PRICE</span>
      <span>AMOUNT</span>
      <span>WALLET</span>
      <span>W.VOL</span>
      <span>EXPIRES</span>
    </div>
  )
}

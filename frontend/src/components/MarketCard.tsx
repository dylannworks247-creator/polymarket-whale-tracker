import { Market } from "@/lib/types"
import { Countdown } from "./Countdown"

function fmtUSD(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`
  if (n >= 1_000)     return `$${(n / 1_000).toFixed(1)}K`
  return `$${n.toFixed(0)}`
}

export function MarketCard({ market }: { market: Market }) {
  const urgent = market.hours_left <= 1
  const alert  = market.hours_left <= 3
  const glowColor = urgent ? "var(--red)" : alert ? "var(--amber)" : "var(--border)"

  return (
    <div
      className="panel p-3 flex flex-col gap-2 hover:bg-white/5 transition-all"
      style={{ borderColor: glowColor, boxShadow: urgent ? `0 0 12px rgba(255,56,96,0.2)` : "none" }}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs leading-snug line-clamp-2" style={{ color: "var(--text)" }}>
          {market.title}
        </p>
        {urgent && <span className="tag-urgent whitespace-nowrap blink">FINAL HOUR</span>}
        {!urgent && alert && <span className="tag-alert whitespace-nowrap">3H LEFT</span>}
      </div>

      <div className="flex items-center justify-between text-xs" style={{ color: "var(--muted)" }}>
        <span>Vol: <strong style={{ color: "var(--text)" }}>{fmtUSD(market.volume)}</strong></span>
        <span>Liq: <strong style={{ color: "var(--text)" }}>{fmtUSD(market.liquidity)}</strong></span>
        <Countdown hours={market.hours_left} />
      </div>
    </div>
  )
}

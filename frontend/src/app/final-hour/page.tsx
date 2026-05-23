"use client"
import { useWhaleFeed } from "@/lib/useWhaleFeed"
import { TradeRow, TradeTableHeader } from "@/components/TradeRow"
import { MarketCard } from "@/components/MarketCard"
import { EmptyState } from "@/components/EmptyState"

export default function FinalHourPage() {
  const { trades, markets } = useWhaleFeed()

  const finalHourMarkets = markets.filter(m => m.hours_left <= 1)
  const threeHourMarkets = markets.filter(m => m.hours_left > 1 && m.hours_left <= 3)
  const finalHourTrades  = trades.filter(t => t.hours_left !== null && t.hours_left <= 1)
  const recentTrades     = trades.filter(t => t.hours_left !== null && t.hours_left <= 3)

  return (
    <div className="flex flex-col gap-5">
      {/* header */}
      <div>
        <h1 className="font-display text-lg tracking-widest glow-red" style={{ color: "var(--red)" }}>
          ⚡ FINAL HOUR MARKETS
        </h1>
        <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
          Highest-urgency zone — smart money watches this page closest to resolution
        </p>
      </div>

      {/* 1-hour band */}
      <section>
        <div className="flex items-center gap-3 mb-2">
          <span className="tag-urgent blink">EXPIRING &lt; 1 HOUR</span>
          <span className="text-xs" style={{ color: "var(--muted)" }}>{finalHourMarkets.length} markets</span>
        </div>
        {finalHourMarkets.length === 0
          ? <EmptyState message="No markets expiring within 1 hour right now" />
          : (
            <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}>
              {finalHourMarkets.map(m => <MarketCard key={m.id} market={m} />)}
            </div>
          )
        }
      </section>

      {/* 1–3 hour band */}
      <section>
        <div className="flex items-center gap-3 mb-2">
          <span className="tag-alert">EXPIRING 1–3 HOURS</span>
          <span className="text-xs" style={{ color: "var(--muted)" }}>{threeHourMarkets.length} markets</span>
        </div>
        {threeHourMarkets.length === 0
          ? <p className="text-xs py-4 text-center" style={{ color: "var(--muted)" }}>No markets in 1–3h window</p>
          : (
            <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}>
              {threeHourMarkets.map(m => <MarketCard key={m.id} market={m} />)}
            </div>
          )
        }
      </section>

      {/* whale trades in this zone */}
      <section className="panel overflow-hidden">
        <div className="flex items-center justify-between px-3 py-2 border-b" style={{ borderColor: "var(--border)" }}>
          <span className="font-display text-xs tracking-widest" style={{ color: "var(--red)" }}>
            WHALE TRADES IN ≤3H MARKETS
          </span>
          <span className="text-xs" style={{ color: "var(--muted)" }}>{recentTrades.length} trades</span>
        </div>
        <TradeTableHeader />
        <div className="overflow-y-auto" style={{ maxHeight: 400 }}>
          {recentTrades.length === 0
            ? <EmptyState message="No whale trades yet in expiring markets" />
            : recentTrades.map((t, i) => <TradeRow key={t.id || i} trade={t} />)
          }
        </div>
      </section>
    </div>
  )
}

"use client"
import { useWhaleFeed } from "@/lib/useWhaleFeed"
import { TradeRow, TradeTableHeader } from "@/components/TradeRow"
import { MarketCard } from "@/components/MarketCard"
import { EmptyState } from "@/components/EmptyState"
import { useState } from "react"

export default function Home() {
  const { trades, markets } = useWhaleFeed()
  const [filter, setFilter] = useState<"all" | "urgent" | "alert">("all")

  const filteredTrades = trades.filter(t => {
    if (filter === "urgent") return t.signal === "URGENT"
    if (filter === "alert")  return t.signal === "URGENT" || t.signal === "ALERT"
    return true
  })

  const soonMarkets = markets.filter(m => m.hours_left <= 6).slice(0, 12)

  return (
    <div className="flex flex-col gap-4">
      {/* page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-lg glow-text tracking-widest" style={{ color: "var(--accent)" }}>
            LIVE WHALE FEED
          </h1>
          <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
            Real-time smart-money trades · min $500 · sorted by entry time
          </p>
        </div>
        <div className="flex gap-1">
          {(["all", "alert", "urgent"] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className="px-3 py-1 text-xs font-display tracking-wider rounded-sm transition-all uppercase"
              style={{
                color:      filter === f ? "var(--bg)"    : "var(--text)",
                background: filter === f ? "var(--accent)" : "transparent",
                border:     `1px solid ${filter === f ? "var(--accent)" : "var(--border)"}`,
              }}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* grid layout */}
      <div className="grid gap-4" style={{ gridTemplateColumns: "1fr 300px" }}>
        {/* left: trade feed */}
        <div className="panel overflow-hidden">
          <div className="flex items-center justify-between px-3 py-2 border-b" style={{ borderColor: "var(--border)" }}>
            <span className="font-display text-xs tracking-widest" style={{ color: "var(--accent)" }}>
              TRADE STREAM
            </span>
            <span className="text-xs" style={{ color: "var(--muted)" }}>
              {filteredTrades.length} signals
            </span>
          </div>
          <TradeTableHeader />
          <div className="overflow-y-auto" style={{ maxHeight: "calc(100vh - 220px)" }}>
            {filteredTrades.length === 0
              ? <EmptyState />
              : filteredTrades.map((t, i) => <TradeRow key={t.id || i} trade={t} />)
            }
          </div>
        </div>

        {/* right: expiring soon */}
        <div className="flex flex-col gap-3">
          <div className="panel px-3 py-2 flex items-center justify-between">
            <span className="font-display text-xs tracking-widest" style={{ color: "var(--accent)" }}>
              EXPIRING ≤ 6H
            </span>
            <span className="text-xs" style={{ color: "var(--muted)" }}>
              {soonMarkets.length} markets
            </span>
          </div>
          <div className="flex flex-col gap-2 overflow-y-auto" style={{ maxHeight: "calc(100vh - 220px)" }}>
            {soonMarkets.length === 0
              ? <EmptyState message="No markets expiring within 6 hours" />
              : soonMarkets.map(m => <MarketCard key={m.id} market={m} />)
            }
          </div>
        </div>
      </div>
    </div>
  )
}

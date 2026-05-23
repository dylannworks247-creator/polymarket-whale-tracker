"use client"
import { useEffect, useState } from "react"
import { WalletStat } from "@/lib/types"
import { EmptyState } from "@/components/EmptyState"

const API = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000"

function short(addr: string) {
  if (!addr || addr === "unknown") return "unknown"
  return addr.slice(0, 8) + "…" + addr.slice(-6)
}

function fmtUSD(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`
  if (n >= 1_000)     return `$${(n / 1_000).toFixed(1)}K`
  return `$${n.toFixed(0)}`
}

function WinBar({ rate }: { rate: number }) {
  const color = rate >= 60 ? "var(--green)" : rate >= 45 ? "var(--accent)" : "var(--red)"
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 rounded-full" style={{ background: "var(--border)" }}>
        <div className="h-full rounded-full transition-all" style={{ width: `${rate}%`, background: color }} />
      </div>
      <span className="text-xs font-display" style={{ color, minWidth: 36 }}>{rate}%</span>
    </div>
  )
}

export default function LeaderboardPage() {
  const [wallets, setWallets] = useState<WalletStat[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const r = await fetch(`${API}/api/leaderboard`)
        const d = await r.json()
        setWallets(d.data || [])
      } catch {
        setWallets([])
      } finally {
        setLoading(false)
      }
    }
    load()
    const i = setInterval(load, 30_000)
    return () => clearInterval(i)
  }, [])

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="font-display text-lg tracking-widest" style={{ color: "var(--accent)" }}>
          WALLET LEADERBOARD
        </h1>
        <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
          Smart-money wallets ranked by total volume seen this session
        </p>
      </div>

      <div className="panel overflow-hidden">
        {/* header */}
        <div
          className="grid px-4 py-2 text-xs font-display tracking-wider"
          style={{
            gridTemplateColumns: "32px 1fr 100px 80px 80px 160px",
            color: "var(--muted)",
            borderBottom: "1px solid var(--border)",
          }}
        >
          <span>#</span>
          <span>WALLET</span>
          <span>VOLUME</span>
          <span>TRADES</span>
          <span>WIN%</span>
          <span>PERFORMANCE</span>
        </div>

        {loading && (
          <div className="py-12 text-center text-xs" style={{ color: "var(--muted)" }}>
            <span className="blink">Loading wallet data…</span>
          </div>
        )}

        {!loading && wallets.length === 0 && (
          <EmptyState message="No whale wallets seen yet — waiting for trades" />
        )}

        {!loading && wallets.map((w, i) => (
          <div
            key={w.address}
            className="grid px-4 py-2.5 text-xs border-b hover:bg-white/5 transition-colors items-center"
            style={{
              gridTemplateColumns: "32px 1fr 100px 80px 80px 160px",
              borderColor: "var(--border)",
            }}
          >
            <span className="font-display" style={{ color: i < 3 ? "var(--amber)" : "var(--muted)" }}>
              {i + 1}
            </span>
            <span className="font-mono" style={{ color: "var(--accent)" }} title={w.address}>
              {short(w.address)}
            </span>
            <span className="font-display" style={{ color: "var(--text)" }}>{fmtUSD(w.volume)}</span>
            <span style={{ color: "var(--text)" }}>{w.trades}</span>
            <span style={{ color: "var(--muted)" }}>—</span>
            <WinBar rate={w.win_rate} />
          </div>
        ))}
      </div>

      <p className="text-xs text-center" style={{ color: "var(--muted)" }}>
        Win rates calculated as trades close to market resolution · Updates every 30s
      </p>
    </div>
  )
}

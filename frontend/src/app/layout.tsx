"use client"
import "./globals.css"
import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"

const API = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000"

function StatusBar() {
  const [status, setStatus] = useState<{ api_ok: boolean; ws_connected: boolean; utc: string } | null>(null)
  const [utc, setUtc] = useState("")

  useEffect(() => {
    const poll = async () => {
      try {
        const r = await fetch(`${API}/api/status`)
        const d = await r.json()
        setStatus(d)
      } catch {
        setStatus({ api_ok: false, ws_connected: false, utc: "" })
      }
    }
    poll()
    const i1 = setInterval(poll, 5000)
    const i2 = setInterval(() => setUtc(new Date().toUTCString().slice(17, 25)), 1000)
    return () => { clearInterval(i1); clearInterval(i2) }
  }, [])

  const dot = (ok: boolean) => (
    <span className={`inline-block w-2 h-2 rounded-full mr-1 ${ok ? "bg-green-400" : "bg-red-500 blink"}`} />
  )

  return (
    <div className="flex items-center gap-4 text-xs font-mono" style={{ color: "var(--muted)" }}>
      <span>{dot(status?.api_ok ?? false)} API</span>
      <span>{dot(status?.ws_connected ?? false)} WS</span>
      <span style={{ color: "var(--accent)" }} className="glow-text font-display">{utc} UTC</span>
    </div>
  )
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname()

  const navItems = [
    { href: "/",             label: "WHALE FEED" },
    { href: "/final-hour",   label: "FINAL HOUR" },
    { href: "/leaderboard",  label: "WALLETS" },
  ]

  return (
    <html lang="en">
      <head>
        <title>PolyWhale — Smart Money Tracker</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body>
        {/* top bar */}
        <header
          className="sticky top-0 z-50 flex items-center justify-between px-4 py-2 border-b"
          style={{ background: "rgba(5,8,16,0.96)", borderColor: "var(--border)", backdropFilter: "blur(8px)" }}
        >
          <div className="flex items-center gap-6">
            <span className="font-display text-base glow-text tracking-widest" style={{ color: "var(--accent)" }}>
              ◈ POLYWHALE
            </span>
            <nav className="flex gap-1">
              {navItems.map(n => (
                <Link
                  key={n.href}
                  href={n.href}
                  className="px-3 py-1 text-xs font-mono tracking-wider transition-all rounded-sm"
                  style={{
                    color:      path === n.href ? "var(--bg)"    : "var(--text)",
                    background: path === n.href ? "var(--accent)" : "transparent",
                    border:     `1px solid ${path === n.href ? "var(--accent)" : "transparent"}`,
                  }}
                >
                  {n.label}
                </Link>
              ))}
            </nav>
          </div>
          <StatusBar />
        </header>

        <main className="min-h-screen p-3">{children}</main>
      </body>
    </html>
  )
}

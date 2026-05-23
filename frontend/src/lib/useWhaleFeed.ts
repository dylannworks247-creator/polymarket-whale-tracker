"use client"
import { useEffect, useRef, useState } from "react"
import { Trade, Market } from "./types"

const API = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000"
const WS_URL = API.replace(/^http/, "ws") + "/ws"

export function useWhaleFeed() {
  const [trades, setTrades]   = useState<Trade[]>([])
  const [markets, setMarkets] = useState<Market[]>([])
  const [wsOk, setWsOk]       = useState(false)
  const wsRef = useRef<WebSocket | null>(null)

  useEffect(() => {
    let retryTimer: ReturnType<typeof setTimeout>

    function connect() {
      try {
        const ws = new WebSocket(WS_URL)
        wsRef.current = ws

        ws.onopen = () => setWsOk(true)

        ws.onmessage = (ev) => {
          try {
            const msg = JSON.parse(ev.data)
            if (msg.type === "init") {
              setMarkets(msg.markets || [])
              setTrades(msg.trades  || [])
            } else if (msg.type === "new_trade") {
              setTrades(prev => [msg.data, ...prev].slice(0, 200))
            } else if (msg.type === "markets_update") {
              setMarkets(msg.data || [])
            }
          } catch {}
        }

        ws.onerror  = () => setWsOk(false)
        ws.onclose  = () => {
          setWsOk(false)
          retryTimer = setTimeout(connect, 5000)
        }
      } catch {
        retryTimer = setTimeout(connect, 5000)
      }
    }

    connect()
    return () => {
      clearTimeout(retryTimer)
      wsRef.current?.close()
    }
  }, [])

  return { trades, markets, wsOk }
}

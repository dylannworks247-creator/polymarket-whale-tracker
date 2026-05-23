"use client"
import { useEffect, useState } from "react"

function fmt(h: number) {
  const totalMin = Math.max(0, Math.round(h * 60))
  const hh = Math.floor(totalMin / 60)
  const mm  = totalMin % 60
  if (hh === 0) return `${mm}m`
  return `${hh}h ${mm}m`
}

export function Countdown({ hours }: { hours: number }) {
  const [display, setDisplay] = useState(fmt(hours))
  const urgent = hours <= 1
  const alert  = hours <= 3

  useEffect(() => {
    setDisplay(fmt(hours))
    const i = setInterval(() => setDisplay(fmt(hours - 1 / 3600)), 1000)
    return () => clearInterval(i)
  }, [hours])

  return (
    <span
      className={`font-display text-xs ${urgent ? "glow-red blink" : alert ? "glow-amber" : ""}`}
      style={{ color: urgent ? "var(--red)" : alert ? "var(--amber)" : "var(--text)" }}
    >
      ⏱ {display}
    </span>
  )
}

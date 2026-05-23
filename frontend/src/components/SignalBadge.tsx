export function SignalBadge({ level }: { level: string }) {
  if (level === "URGENT") return <span className="tag-urgent glow-red">⚡ URGENT</span>
  if (level === "ALERT")  return <span className="tag-alert  glow-amber">▲ ALERT</span>
  return                         <span className="tag-watch  ">◎ WATCH</span>
}

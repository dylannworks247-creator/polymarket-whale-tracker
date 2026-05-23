export function EmptyState({ message }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-3" style={{ color: "var(--muted)" }}>
      <span className="text-4xl opacity-30">◎</span>
      <p className="font-display tracking-widest text-sm">
        {message || "Live market feed unavailable"}
      </p>
      <p className="text-xs opacity-50">Awaiting connection to Polymarket data stream</p>
    </div>
  )
}

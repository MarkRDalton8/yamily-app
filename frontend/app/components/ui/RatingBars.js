// Tripadvisor-style rating distribution. `counts` is { '5': n, '4': n, ... }.
export default function RatingBars({ counts = {}, className = '' }) {
  const rows = [5, 4, 3, 2, 1].map((star) => ({ star, n: Number(counts[star] || counts[String(star)] || 0) }))
  const total = rows.reduce((s, r) => s + r.n, 0)
  const max = Math.max(1, ...rows.map((r) => r.n))

  return (
    <div className={className} role="img" aria-label="Rating distribution">
      {rows.map(({ star, n }) => (
        <div key={star} className="flex items-center gap-2 mb-1.5 text-sm">
          <span className="w-10 text-gray-600 shrink-0">{star} ●</span>
          <div className="flex-1 h-2.5 rounded-full bg-gray-100 overflow-hidden">
            <div className="h-full rounded-full bg-brand-600" style={{ width: `${(n / max) * 100}%` }} />
          </div>
          <span className="w-8 text-right text-gray-500 shrink-0">{n}</span>
        </div>
      ))}
      {total === 0 && <p className="text-sm text-gray-400 mt-1">No reviews yet</p>}
    </div>
  )
}

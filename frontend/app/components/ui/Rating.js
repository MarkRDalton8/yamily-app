// Tripadvisor-style bubble rating display. Renders 5 circles, `value` of them
// filled in brand teal. Accessible single label, decorative bubbles.
const SIZES = { sm: 'text-sm', md: 'text-lg', lg: 'text-2xl' }

export default function Rating({ value = 0, size = 'md', showValue = false, count, className = '' }) {
  const rounded = Math.round(value)
  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      <span className={`leading-none ${SIZES[size] || SIZES.md}`} aria-label={`${value} out of 5`}>
        {[1, 2, 3, 4, 5].map((i) => (
          <span key={i} aria-hidden="true" className={i <= rounded ? 'text-brand-600' : 'text-gray-300'}>
            ●
          </span>
        ))}
      </span>
      {showValue && <span className="font-bold text-gray-900">{Number(value).toFixed(1)}</span>}
      {count != null && <span className="text-gray-500 text-sm">({count})</span>}
    </span>
  )
}

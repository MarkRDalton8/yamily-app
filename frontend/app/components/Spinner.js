// Reusable loading spinner (replaces bare "Loading..." text).
export default function Spinner({ label = 'Loading...', className = '' }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 py-8 ${className}`}
      role="status"
      aria-live="polite"
    >
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-brand-600" />
      <p className="text-gray-600">{label}</p>
    </div>
  )
}

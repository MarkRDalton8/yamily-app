'use client'
import Link from 'next/link'

// Reusable button. Variants + sizes centralize the visual language so pages
// stop hand-rolling Tailwind. Renders an <a>/Link when `href` is passed.
const VARIANTS = {
  primary: 'bg-brand-600 text-white hover:bg-brand-700 disabled:bg-gray-400',
  secondary: 'bg-gray-100 text-gray-900 hover:bg-gray-200 border border-gray-200 disabled:opacity-50',
  danger: 'border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50',
  success: 'bg-green-600 text-white hover:bg-green-700 disabled:bg-gray-400',
  ghost: 'text-gray-700 hover:bg-gray-100 disabled:opacity-50',
}

const SIZES = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2',
  lg: 'px-6 py-3 text-lg',
}

export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  href,
  className = '',
  children,
  disabled,
  ...props
}) {
  const cls = [
    'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors',
    'focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 disabled:cursor-not-allowed',
    VARIANTS[variant] || VARIANTS.primary,
    SIZES[size] || SIZES.md,
    className,
  ].join(' ')

  if (href) {
    return (
      <Link href={href} className={cls} {...props}>
        {children}
      </Link>
    )
  }

  return (
    <button className={cls} disabled={disabled || loading} aria-busy={loading} {...props}>
      {loading && (
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  )
}

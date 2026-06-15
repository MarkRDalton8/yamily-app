'use client'
// Support / donations section — "cheaper than therapy" voice, Ko-fi backed.
// Ko-fi handle comes from an env var so it's not hardcoded:
//   NEXT_PUBLIC_KOFI_HANDLE=yourhandle
const KOFI_HANDLE = process.env.NEXT_PUBLIC_KOFI_HANDLE || 'yamily'
const KOFI_URL = `https://ko-fi.com/${KOFI_HANDLE}`

export default function SupportSection({ variant = 'full' }) {
  // Compact variant for the bottom of pages like the event summary
  if (variant === 'compact') {
    return (
      <div className="max-w-2xl mx-auto my-8 text-center">
        <p className="text-gray-600 mb-3">
          🦃 Enjoyed the recap? Yamily runs on tips (and spite).
        </p>
        <a
          href={KOFI_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Support Yamily on Ko-fi"
          className="inline-block bg-brand-600 text-white px-5 py-2.5 rounded-lg font-semibold hover:bg-brand-700 transition-colors"
        >
          ☕ Buy us a coffee
        </a>
      </div>
    )
  }

  // Full variant for the homepage
  return (
    <section className="max-w-3xl mx-auto my-16 px-4">
      <div className="rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50 to-brand-50 p-8 text-center">
        <div className="text-4xl mb-3" aria-hidden="true">🦃</div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          Cheaper Than Family Therapy
        </h2>
        <p className="text-gray-600 max-w-xl mx-auto mb-6">
          You survived another gathering. Yamily helped. Your cousin still won&apos;t
          apologize — but you can support the app that let you rate them. Tips keep
          the AI aunts showing up uninvited.
        </p>
        <a
          href={KOFI_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Support Yamily on Ko-fi"
          className="inline-block bg-brand-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-brand-700 transition-colors"
        >
          ☕ Support Yamily
        </a>
      </div>
    </section>
  )
}

'use client'

import { useEffect, useState } from 'react'

// Once dismissed, stay quiet for this long before offering again.
const DISMISS_KEY = 'yamily_install_dismissed_until'
const SNOOZE_MS = 14 * 24 * 60 * 60 * 1000 // 14 days

function isSnoozed() {
  if (typeof window === 'undefined') return true
  const until = Number(localStorage.getItem(DISMISS_KEY) || 0)
  return Date.now() < until
}

export default function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [showPrompt, setShowPrompt] = useState(false)

  useEffect(() => {
    // Respect a prior dismissal — don't re-show on every page load.
    if (isSnoozed()) return

    const handler = (e) => {
      e.preventDefault()
      setDeferredPrompt(e)
      setShowPrompt(true)
    }

    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  const snooze = () => {
    try { localStorage.setItem(DISMISS_KEY, String(Date.now() + SNOOZE_MS)) } catch {}
  }

  const handleInstall = async () => {
    if (!deferredPrompt) return
    deferredPrompt.prompt()
    await deferredPrompt.userChoice
    setDeferredPrompt(null)
    setShowPrompt(false)
    snooze() // installed or not, stop nagging
  }

  const handleDismiss = () => {
    setShowPrompt(false)
    snooze()
  }

  // Don't show if already installed or prompt not available
  if (!showPrompt) return null

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-sm bg-gradient-to-r from-brand-600 to-brand-600 text-white rounded-lg shadow-xl p-4 z-50 animate-slide-up">
      <div className="flex items-start gap-3">
        <div className="text-2xl">🎉</div>
        <div className="flex-1">
          <h3 className="font-bold mb-1">Install Yamily</h3>
          <p className="text-sm text-brand-100 mb-3">
            Add to your home screen for quick access!
          </p>
          <div className="flex gap-2">
            <button
              onClick={handleInstall}
              className="px-4 py-2 bg-white text-brand-600 rounded-lg font-medium text-sm hover:bg-gray-100 transition-colors"
            >
              Install
            </button>
            <button
              onClick={handleDismiss}
              className="px-4 py-2 bg-brand-700 text-white rounded-lg font-medium text-sm hover:bg-brand-700 transition-colors"
            >
              Not Now
            </button>
          </div>
        </div>
        <button
          onClick={handleDismiss}
          className="text-white hover:text-gray-200 text-xl"
        >
          ×
        </button>
      </div>
    </div>
  )
}

'use client'

import { useState } from 'react'
import FeedbackModal from './components/FeedbackModal'
import SupportSection from './components/SupportSection'
import Button from './components/ui/Button'
import Card from './components/ui/Card'
import Rating from './components/ui/Rating'

export default function HomePage() {
  const [showFeedback, setShowFeedback] = useState(false)
  return (
    <div className="min-h-screen bg-white">
      {/* Navigation Bar */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-1.5">
              <span className="text-brand-600 text-2xl">●</span>
              <span className="text-xl font-extrabold text-gray-900">Yamily</span>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                onClick={() => setShowFeedback(true)}
                className="px-3 py-2 text-gray-600 hover:text-brand-600 font-medium transition-colors text-sm"
              >
                Feedback
              </button>
              <Button href="/login" variant="ghost" size="sm">Log In</Button>
              <Button href="/register" size="sm">Sign Up</Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <div className="bg-gradient-to-b from-brand-50 to-white border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-24 pb-16 text-center">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-gray-900 mb-4">
            What <span className="text-brand-600">really</span> happened at dinner?
          </h1>
          <p className="text-lg sm:text-xl text-gray-600 mb-6 max-w-2xl mx-auto">
            Honest, anonymous reviews of your family gatherings — rated by the people who survived them.
          </p>
          <div className="flex items-center justify-center gap-2 mb-8">
            <Rating value={4} size="lg" />
            <span className="font-bold text-gray-900">4.2</span>
            <span className="text-gray-500">· thousands of gatherings reviewed</span>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button href="/register" size="lg">Get started — it&apos;s free</Button>
            <Button href="/join" variant="secondary" size="lg">Have an invite code?</Button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            ['🍽️', 'Rate the chaos', 'Food, drama, alcohol, and conversation — the categories that actually matter, on a 5-bubble scale.'],
            ['💬', 'Live event feed', "Photos and hot takes while the party's still happening. Real-time commentary on the unfolding madness."],
            ['🎭', 'Stay anonymous', 'Pick a pseudonym, review honestly. What happens at Thanksgiving stays at Thanksgiving… sort of.'],
          ].map(([emoji, title, body]) => (
            <Card key={title} className="hover:shadow-lg transition-shadow">
              <div className="text-4xl mb-4">{emoji}</div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">{title}</h3>
              <p className="text-gray-600">{body}</p>
            </Card>
          ))}
        </div>

        {/* How it works */}
        <Card className="mt-16 sm:mt-20 p-8 sm:p-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-8 text-center">How it works</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              ['1', 'Create an event', 'Set up your gathering and invite guests with a shareable link.'],
              ['2', 'Share & comment', 'Post photos and reactions in the live feed during the event.'],
              ['3', 'Review honestly', "Rate and review once it's over. The truth shall set you free."],
            ].map(([n, title, body]) => (
              <div key={n} className="text-center">
                <div className="w-14 h-14 bg-brand-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-xl font-bold text-brand-700">{n}</span>
                </div>
                <h3 className="font-bold text-lg text-gray-900 mb-2">{title}</h3>
                <p className="text-gray-600">{body}</p>
              </div>
            ))}
          </div>
        </Card>

        {/* Final CTA */}
        <div className="mt-16 sm:mt-20 bg-brand-600 rounded-2xl shadow-xl p-8 sm:p-12 text-white text-center">
          <h2 className="text-2xl sm:text-3xl font-bold mb-3">Ready to document the madness?</h2>
          <p className="text-lg mb-8 text-brand-50">Join people everywhere finally being honest about their gatherings.</p>
          <Button href="/register" variant="secondary" size="lg" className="!bg-white !text-brand-700 hover:!bg-gray-100">
            Start your first event
          </Button>
        </div>
      </div>

      {/* Support / donations */}
      <SupportSection variant="full" />

      {/* Footer */}
      <footer className="bg-gray-50 border-t border-gray-200 py-8">
        <div className="max-w-6xl mx-auto px-4 text-center text-gray-600">
          <p className="mb-1 font-semibold text-gray-800"><span className="text-brand-600">●</span> Yamily</p>
          <p className="text-sm">Honest reviews for your gatherings. Because every dinner party deserves a rating.</p>
        </div>
      </footer>

      <FeedbackModal isOpen={showFeedback} onClose={() => setShowFeedback(false)} />
    </div>
  )
}

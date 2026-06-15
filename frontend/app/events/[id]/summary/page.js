'use client'
import Spinner from '@/app/components/Spinner'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { API_URL } from '@/app/lib/api'
import Link from 'next/link'
import SupportSection from '@/app/components/SupportSection'
import Rating from '@/app/components/ui/Rating'

export default function EventSummaryPage() {
  const params = useParams()
  const router = useRouter()
  const eventId = params.id

  const [event, setEvent] = useState(null)
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchEventSummary()
  }, [eventId])

  async function fetchEventSummary() {
    try {
      // This endpoint works without authentication
      const response = await fetch(`${API_URL}/events/${eventId}/summary`)

      if (!response.ok) {
        throw new Error('Failed to fetch event summary')
      }

      const data = await response.json()
      setEvent(data.event)
      setSummary(data.summary)
    } catch (err) {
      console.error('Error:', err)
      setError('Unable to load event summary')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Spinner label="Loading event recap..." />
      </div>
    )
  }

  if (error || !event) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-gray-700 text-lg mb-4">{error || 'Event not found'}</p>
          <Link href="/my-events" className="text-brand-600 hover:text-brand-700">
            Go to My Events
          </Link>
        </div>
      </div>
    )
  }

  // Full, literal class strings so Tailwind can detect them at build time
  // (dynamic `bg-${color}-600` strings are never compiled and render unstyled).
  const categoryColors = [
    { bar: 'bg-brand-600', bg: 'bg-brand-50', text: 'text-brand-600' },
    { bar: 'bg-brand-600', bg: 'bg-brand-50', text: 'text-brand-600' },
    { bar: 'bg-green-600', bg: 'bg-green-50', text: 'text-green-600' },
    { bar: 'bg-orange-600', bg: 'bg-orange-50', text: 'text-orange-600' },
    { bar: 'bg-brand-600', bg: 'bg-brand-50', text: 'text-brand-600' },
    { bar: 'bg-indigo-600', bg: 'bg-indigo-50', text: 'text-indigo-600' },
    { bar: 'bg-red-600', bg: 'bg-red-50', text: 'text-red-600' },
    { bar: 'bg-yellow-600', bg: 'bg-yellow-50', text: 'text-yellow-600' },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-50 via-brand-50 to-brand-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 mb-8">
        <div className="max-w-5xl mx-auto px-4 py-6">
          <Link href="/my-events" className="text-brand-600 hover:text-brand-700 text-sm mb-2 inline-block">
            ← Back to My Events
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {event.event_name}
          </h1>
          <p className="text-gray-600">
            Event Recap • {new Date(event.event_date).toLocaleDateString()}
          </p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 pb-12">
        {/* FOMO Message */}
        {event.status === 'ended' && (
          <div className="bg-gradient-to-r from-brand-600 to-brand-600 text-white rounded-xl p-6 mb-8 text-center shadow-lg">
            <p className="text-xl font-bold mb-2">
              You missed out! 🎉
            </p>
            <p className="text-brand-100">
              Here's what happened at {event.event_name}
            </p>
          </div>
        )}

        {/* Key Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow-md p-6 text-center">
            <div className="text-3xl font-bold text-brand-600 mb-1">
              {summary.total_attendees}
            </div>
            <div className="text-sm text-gray-600">
              {summary.total_attendees === 1 ? 'Guest' : 'Guests'}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 text-center">
            <div className="text-3xl font-bold text-brand-600 mb-1">
              {summary.total_reviews}
            </div>
            <div className="text-sm text-gray-600">
              {summary.total_reviews === 1 ? 'Review' : 'Reviews'}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 text-center">
            <div className="text-3xl font-bold text-green-600 mb-1">
              {summary.total_comments}
            </div>
            <div className="text-sm text-gray-600">
              {summary.total_comments === 1 ? 'Comment' : 'Comments'}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 text-center">
            <div className="text-3xl font-bold text-orange-600 mb-1">
              {summary.total_photos}
            </div>
            <div className="text-sm text-gray-600">
              {summary.total_photos === 1 ? 'Photo' : 'Photos'}
            </div>
          </div>
        </div>

        {/* Average Ratings - Dynamic based on event categories */}
        {summary.total_reviews > 0 && summary.avg_ratings && (
          <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Overall Ratings
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {Object.entries(summary.avg_ratings).map(([categoryName, avgValue], index) => {
                const color = categoryColors[index % categoryColors.length]
                // Find the category emoji from event categories
                const category = event.categories?.find(c => c.category_name === categoryName)
                const emoji = category?.category_emoji || '⭐'

                return (
                  <div key={categoryName}>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-gray-700 font-medium">
                        {emoji} {categoryName}
                      </span>
                      <span className="text-gray-900 font-bold">
                        {avgValue.toFixed(1)} / 5
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div
                        className={`${color.bar} h-3 rounded-full`}
                        style={{ width: `${(avgValue / 5) * 100}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Photo Gallery */}
        {summary.photos.length > 0 && (
          <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Photo Highlights ({summary.photos.length})
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {summary.photos.map((photo, index) => (
                <div key={index} className="aspect-square rounded-lg overflow-hidden shadow-md">
                  <img
                    src={photo.photo_url}
                    alt={`Event photo ${index + 1}`}
                    className="w-full h-full object-cover hover:scale-105 transition-transform cursor-pointer"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Reviews */}
        {summary.reviews.length > 0 && (
          <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Reviews ({summary.reviews.length})
            </h2>
            <div className="space-y-6">
              {summary.reviews.map(review => (
                <div key={review.id} className="border-b border-gray-200 pb-6 last:border-0 last:pb-0">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-500 to-brand-500 flex items-center justify-center text-white font-bold">
                      {review.display_name?.charAt(0).toUpperCase() || '?'}
                    </div>
                    <div>
                      <div className="font-semibold text-gray-900">
                        {review.display_name || 'Anonymous'}
                      </div>
                      <div className="text-xs text-gray-500">
                        {new Date(review.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </div>

                  {/* Dynamic ratings based on event categories */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
                    {review.ratings && Object.entries(review.ratings).map(([categoryName, rating], index) => {
                      const color = categoryColors[index % categoryColors.length]
                      return (
                        <div key={categoryName} className={`text-center py-2 ${color.bg} rounded`}>
                          <div className="text-xs text-gray-600 mb-1">{categoryName}</div>
                          <div className="flex justify-center">
                            <Rating value={rating} size="sm" />
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  {review.memorable_moment && (
                    <div className="bg-gradient-to-br from-yellow-50 to-orange-50 rounded-lg p-4">
                      <div className="text-xs font-semibold text-gray-600 mb-1">
                        💭 Memorable Moment
                      </div>
                      <p className="text-gray-800">{review.memorable_moment}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Comments */}
        {summary.comments.length > 0 && (
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Live Feed Highlights ({summary.comments.length})
            </h2>
            <div className="space-y-4">
              {summary.comments.map(comment => (
                <div key={comment.id} className="bg-gradient-to-br from-brand-50 to-brand-50 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-500 to-brand-500 flex items-center justify-center text-white font-bold flex-shrink-0">
                      {comment.display_name?.charAt(0).toUpperCase() || '?'}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-gray-900">
                          {comment.display_name || 'Anonymous'}
                        </span>
                        <span className="text-xs text-gray-500">
                          {new Date(comment.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      {comment.comment_text && (
                        <p className="text-gray-700 mb-2">{comment.comment_text}</p>
                      )}
                      {comment.photo_url && (
                        <img
                          src={comment.photo_url}
                          alt="Comment photo"
                          className="rounded-lg max-w-sm shadow-md"
                        />
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CTA */}
        <div className="mt-12 text-center bg-gradient-to-r from-brand-600 to-brand-600 rounded-xl p-8 text-white">
          <h3 className="text-2xl font-bold mb-3">
            Don't miss the next one!
          </h3>
          <p className="text-brand-100 mb-6">
            Join Yamily to rate and review your own gatherings
          </p>
          <Link
            href="/register"
            className="inline-block px-8 py-3 bg-white text-brand-600 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
          >
            Get Started Free
          </Link>
        </div>

        {/* Support / donations */}
        <SupportSection variant="compact" />
      </div>
    </div>
  )
}

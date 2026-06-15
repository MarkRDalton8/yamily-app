'use client'
import Spinner from '@/app/components/Spinner'
// IMPORTS - Tools and components we need
import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Navbar from '../../../components/Navbar'
import { API_URL } from '../../../lib/api'

export default function SubmitReview() {
  // ROUTING - Get event ID from URL and navigate
  const router = useRouter()
  const params = useParams()
  const eventId = params.id
  
  // STATE - Track if user is logged in
  const [user, setUser] = useState(null)

  // STATE - Track event details and categories
  const [event, setEvent] = useState(null)
  const [categories, setCategories] = useState([])

  // STATE - Track form inputs (all the ratings and review text)
  const [formData, setFormData] = useState({
    ratings: {}, // Dynamic ratings based on event categories
    review_text: '',
    memorable_moments: '',
    tags: []
  })

  // STATE - Track tag input (what user is typing)
  const [tagInput, setTagInput] = useState('')

  // STATE - Track if review was submitted successfully
  const [submitted, setSubmitted] = useState(false)

  // STATE - Track errors
  const [error, setError] = useState('')

  // STATE - Track loading state
  const [loading, setLoading] = useState(false)
  const [loadingEvent, setLoadingEvent] = useState(true)

  // EFFECT - Check if user is logged in when page loads
  useEffect(() => {
    const storedUser = localStorage.getItem('user')
    const token = localStorage.getItem('token')

    // If not logged in, redirect to login page
    if (!storedUser || !token) {
      router.push('/login')
      return
    }

    // Parse and store user info
    setUser(JSON.parse(storedUser))

    // Fetch event details and categories
    fetchEventDetails(token)
  }, [router, eventId])

  // FUNCTION - Fetch event details to get custom categories
  const fetchEventDetails = async (token) => {
    try {
      setLoadingEvent(true)
      const response = await fetch(`${API_URL}/events/${eventId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (!response.ok) {
        throw new Error('Failed to load event details')
      }

      const data = await response.json()
      setEvent(data)
      setCategories(data.categories || [])

      // Initialize ratings with default value of 3 for each category
      const initialRatings = {}
      data.categories.forEach(cat => {
        initialRatings[cat.category_name] = 3
      })
      setFormData(prev => ({
        ...prev,
        ratings: initialRatings
      }))

    } catch (err) {
      setError(err.message)
    } finally {
      setLoadingEvent(false)
    }
  }

  // FUNCTION - Add a tag to the list
  const addTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData({
        ...formData,
        tags: [...formData.tags, tagInput.trim()]
      })
      setTagInput('') // Clear input
    }
  }

  // FUNCTION - Remove a tag from the list
  const removeTag = (tagToRemove) => {
    setFormData({
      ...formData,
      tags: formData.tags.filter(tag => tag !== tagToRemove)
    })
  }

  // FUNCTION - Handle review submission
  const handleSubmit = async (e) => {
    e.preventDefault() // Prevent page reload
    setError('') // Clear previous errors
    setLoading(true) // Show loading state

    try {
      const token = localStorage.getItem('token')
      
      // Call backend to submit review
      const response = await fetch(`${API_URL}/events/${eventId}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` // Send JWT token for auth
        },
        body: JSON.stringify(formData)
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.detail || 'Failed to submit review')
      }

      // Success!
      setSubmitted(true)
      
      // Redirect to event page after 2 seconds
      setTimeout(() => {
        router.push(`/events/${eventId}`)
      }, 2000)
      
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // If not logged in yet, show nothing (will redirect)
  if (!user) {
    return null
  }

  // If still loading event details, show loading state
  if (loadingEvent) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-3xl mx-auto py-12 px-4 text-center">
          <Spinner label="Loading event details..." />
        </div>
      </div>
    )
  }

  // If review submitted, show success message
  if (submitted) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-2xl mx-auto py-12 px-4 text-center">
          <div className="bg-green-100 border-2 border-green-500 rounded-lg p-8">
            <h1 className="text-3xl font-bold text-green-900 mb-4">
              🎉 Review Submitted!
            </h1>
            <p className="text-gray-700">
              Thanks for sharing your thoughts! Redirecting to event page...
            </p>
          </div>
        </div>
      </div>
    )
  }

  // RENDER - Review submission form
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="max-w-3xl mx-auto py-12 px-4">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Submit Review</h1>
          <p className="text-gray-600">
            Rate the event and share your experience!
          </p>
        </div>

        {/* Error message */}
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        {/* Review Form */}
        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-8">
          
          {/* RATINGS SECTION - Dynamic based on event categories */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold mb-4">Ratings</h2>
            <p className="text-sm text-gray-600 mb-6">Rate each category from 1 (terrible) to 5 (amazing)</p>

            {categories.map((category) => {
              const currentRating = formData.ratings[category.category_name] || 3
              const scaleLabels = category.scale_labels || {
                "1": "Terrible",
                "2": "Poor",
                "3": "Good",
                "4": "Great",
                "5": "Amazing"
              }

              return (
                <div key={category.id} className="mb-5">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-gray-800 font-medium">
                      {category.category_emoji && `${category.category_emoji} `}{category.category_name}
                    </label>
                    <span className="text-sm font-medium text-brand-600">{scaleLabels[String(currentRating)]}</span>
                  </div>
                  <div className="flex gap-2" role="radiogroup" aria-label={category.category_name}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        aria-label={`${n} - ${scaleLabels[String(n)] || n}`}
                        aria-pressed={n <= currentRating}
                        onClick={() => setFormData({
                          ...formData,
                          ratings: { ...formData.ratings, [category.category_name]: n }
                        })}
                        className={`text-3xl leading-none transition-transform hover:scale-110 ${n <= currentRating ? 'text-brand-600' : 'text-gray-300'}`}
                      >
                        ●
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-between text-xs text-gray-400 mt-1">
                    <span>{scaleLabels["1"]}</span>
                    <span>{scaleLabels["5"]}</span>
                  </div>
                </div>
              )
            })}
          </div>

          {/* REVIEW TEXT */}
          <div className="mb-6">
            <label className="block text-gray-700 mb-2">Review</label>
            <textarea
              required
              rows="6"
              placeholder="Share your experience... What stood out? Any highlights or lowlights?"
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 placeholder:text-gray-500 text-gray-900"
              value={formData.review_text}
              onChange={(e) => setFormData({...formData, review_text: e.target.value})}
            />
          </div>

          {/* MEMORABLE MOMENTS */}
          <div className="mb-6">
            <label className="block text-gray-700 mb-2">Memorable Moments (Optional)</label>
            <textarea
              rows="3"
              placeholder="Any specific moments that stood out? Uncle Bob's toast? The dog that crashed the party?"
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 placeholder:text-gray-500 text-gray-900"
              value={formData.memorable_moments}
              onChange={(e) => setFormData({...formData, memorable_moments: e.target.value})}
            />
          </div>

          {/* TAGS */}
          <div className="mb-6">
            <label className="block text-gray-700 mb-2">
                Tags (Optional)
                <span className="text-sm text-gray-500"> - Press Enter or click Add Tag after each one</span>
            </label>
            <div className="flex gap-2 mb-2">
            
              <input
                type="text"
                placeholder="e.g., Fondue Fail, Great Music"
                className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 placeholder:text-gray-500 text-gray-900"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addTag()
                  }
                }}
              />
              <button
                type="button"
                onClick={addTag}
                className="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300"
              >
                Add Tag
              </button>
            </div>
            
            {/* Display added tags */}
            {formData.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {formData.tags.map((tag, index) => (
                  <span
                    key={index}
                    className="bg-brand-100 text-brand-700 px-3 py-1 rounded-full text-sm flex items-center gap-2"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      className="text-brand-600 hover:text-brand-700 font-bold"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* SUBMIT BUTTON */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-brand-600 text-white py-3 rounded-lg hover:bg-brand-700 disabled:bg-gray-400 font-semibold text-lg"
          >
            {loading ? 'Submitting Review...' : 'Submit Review'}
          </button>
        </form>
      </div>
    </div>
  )
}
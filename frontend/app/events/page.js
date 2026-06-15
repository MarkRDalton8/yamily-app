'use client'
import { toast } from 'sonner'
// IMPORTS - Tools and components we need
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Navbar from '../components/Navbar'
import { API_URL } from '../lib/api'

// AI personas (shown as selectable cards instead of a buried dropdown)
const PERSONAS = [
  { type: 'karen', emoji: '👵', label: 'Karen', blurb: 'Passive-aggressive Minnesota nice' },
  { type: 'lightweight', emoji: '🍷', label: 'The Lightweight', blurb: 'Drunk & emotional by 8pm' },
  { type: 'genz', emoji: '💀', label: 'Gen Z', blurb: 'Chaotic slang, roasts everyone' },
  { type: 'oversharer', emoji: '🤐', label: 'The Oversharer', blurb: 'Way too much information' },
  { type: 'planner', emoji: '📋', label: 'The Planner', blurb: 'Type-A control freak' },
  { type: 'foodcritic', emoji: '🍽️', label: 'Food Critic', blurb: 'Gordon Ramsay energy' },
  { type: 'dramadetector', emoji: '👀', label: 'Drama Detector', blurb: 'Notices every bit of tension' },
]

const STEPS = ['Basics', 'Guests', 'Ratings', 'Review']

export default function Events() {
  const router = useRouter()

  const [user, setUser] = useState(null)
  const [step, setStep] = useState(1) // 1..4

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    event_date: '',
    expected_guests: [],
    ai_guests: [],
    categories: [
      { category_name: 'Food', category_emoji: '🍽️', display_order: 0, scale_labels: { "1": "Terrible", "2": "Poor", "3": "Good", "4": "Great", "5": "Amazing" } },
      { category_name: 'Drama', category_emoji: '🎭', display_order: 1, scale_labels: { "1": "Peaceful", "2": "Minor Tension", "3": "Awkward", "4": "Arguments", "5": "Jerry Springer" } },
      { category_name: 'Alcohol', category_emoji: '🍷', display_order: 2, scale_labels: { "1": "Dry", "2": "Limited", "3": "Available", "4": "Flowing", "5": "Open Bar" } },
      { category_name: 'Conversation', category_emoji: '💬', display_order: 3, scale_labels: { "1": "Awkward", "2": "Small Talk", "3": "Engaging", "4": "Deep", "5": "Unforgettable" } },
    ],
  })

  const [guestInput, setGuestInput] = useState('')
  const [aiPersonaType, setAiPersonaType] = useState('karen')
  const [aiPersonaName, setAiPersonaName] = useState('')
  const [newCategoryName, setNewCategoryName] = useState('')
  const [newCategoryEmoji, setNewCategoryEmoji] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const storedUser = localStorage.getItem('user')
    const token = localStorage.getItem('token')
    if (!storedUser || !token) {
      router.push('/login')
      return
    }
    setUser(JSON.parse(storedUser))
  }, [router])

  // ── submit ──────────────────────────────────────────────────────────────
  const handleCreateEvent = async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${API_URL}/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(formData),
      })
      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.detail || 'Failed to create event')
      }
      const event = await response.json()
      toast.success('Event created! 🎉')
      router.push(`/events/${event.id}`)
    } catch (err) {
      toast.error(err.message)
      setLoading(false)
    }
  }

  // ── guests ──────────────────────────────────────────────────────────────
  const handleAddGuest = () => {
    if (guestInput.trim()) {
      setFormData({ ...formData, expected_guests: [...formData.expected_guests, guestInput.trim()] })
      setGuestInput('')
    }
  }
  const handleRemoveGuest = (index) =>
    setFormData({ ...formData, expected_guests: formData.expected_guests.filter((_, i) => i !== index) })
  const handleGuestKeyPress = (e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddGuest() } }

  // ── AI guests ───────────────────────────────────────────────────────────
  const handleAddAIGuest = () => {
    if (aiPersonaName.trim()) {
      setFormData({ ...formData, ai_guests: [...formData.ai_guests, { ai_persona_type: aiPersonaType, ai_persona_name: aiPersonaName.trim() }] })
      setAiPersonaName('')
    }
  }
  const handleRemoveAIGuest = (index) =>
    setFormData({ ...formData, ai_guests: formData.ai_guests.filter((_, i) => i !== index) })

  // ── categories ──────────────────────────────────────────────────────────
  const handleAddCategory = () => {
    if (newCategoryName.trim() && formData.categories.length < 8) {
      setFormData({
        ...formData,
        categories: [...formData.categories, { category_name: newCategoryName.trim(), category_emoji: newCategoryEmoji.trim() || '⭐', display_order: formData.categories.length }],
      })
      setNewCategoryName('')
      setNewCategoryEmoji('')
    }
  }
  const handleRemoveCategory = (index) => {
    if (formData.categories.length > 2) {
      setFormData({ ...formData, categories: formData.categories.filter((_, i) => i !== index).map((cat, i) => ({ ...cat, display_order: i })) })
    }
  }
  const handleUpdateCategoryName = (index, newName) => {
    const updated = [...formData.categories]
    updated[index] = { ...updated[index], category_name: newName }
    setFormData({ ...formData, categories: updated })
  }
  const handleUpdateCategoryEmoji = (index, newEmoji) => {
    const updated = [...formData.categories]
    updated[index] = { ...updated[index], category_emoji: newEmoji }
    setFormData({ ...formData, categories: updated })
  }
  const handleUpdateCategoryScale = (categoryIndex, ratingLevel, label) => {
    const updated = [...formData.categories]
    if (!updated[categoryIndex].scale_labels) updated[categoryIndex].scale_labels = {}
    updated[categoryIndex].scale_labels[ratingLevel] = label
    setFormData({ ...formData, categories: updated })
  }

  // ── step navigation ───────────────────────────────────────────────────────
  const canProceed = () => {
    if (step === 1) return formData.title.trim() && formData.event_date
    if (step === 3) return formData.categories.length >= 2 && formData.categories.every(c => c.category_name.trim())
    return true
  }
  const next = () => {
    if (!canProceed()) {
      toast.error(step === 1 ? 'Add a title and date to continue' : 'Add at least 2 named categories')
      return
    }
    setStep(s => Math.min(s + 1, 4))
  }
  const back = () => setStep(s => Math.max(s - 1, 1))

  if (!user) return null

  const inputCls = 'w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 placeholder:text-gray-500 text-gray-900'

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-3xl mx-auto py-10 px-4">
        <h1 className="text-3xl font-bold text-gray-900 mb-1">Create an event</h1>
        <p className="text-gray-600 mb-6">A few quick steps and you&apos;ll have an invite link to share.</p>

        {/* Step indicator */}
        <ol className="flex items-center mb-8">
          {STEPS.map((label, i) => {
            const n = i + 1
            const active = n === step
            const done = n < step
            return (
              <li key={label} className="flex items-center flex-1 last:flex-none">
                <div className="flex flex-col items-center">
                  <div className={`h-9 w-9 rounded-full flex items-center justify-center text-sm font-semibold
                    ${done ? 'bg-brand-600 text-white' : active ? 'bg-brand-600 text-white ring-4 ring-brand-100' : 'bg-gray-200 text-gray-500'}`}>
                    {done ? '✓' : n}
                  </div>
                  <span className={`mt-1 text-xs ${active ? 'text-brand-700 font-semibold' : 'text-gray-500'}`}>{label}</span>
                </div>
                {n < STEPS.length && <div className={`flex-1 h-0.5 mx-2 ${done ? 'bg-brand-600' : 'bg-gray-200'}`} />}
              </li>
            )
          })}
        </ol>

        <div className="bg-white rounded-xl shadow-md p-6 sm:p-8">
          {/* STEP 1 — Basics */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <label className="block text-gray-900 font-semibold mb-2">Event title <span className="text-red-500">*</span></label>
                <input type="text" placeholder="e.g., Dalton Annual Gingerbread House Party" className={inputCls}
                  value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} autoFocus />
              </div>
              <div>
                <label className="block text-gray-900 font-semibold mb-2">Description</label>
                <textarea rows="3" placeholder="Tell guests what to expect..." className={inputCls}
                  value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
              </div>
              <div>
                <label className="block text-gray-900 font-semibold mb-2">Date &amp; time <span className="text-red-500">*</span></label>
                <input type="datetime-local" className={inputCls}
                  value={formData.event_date} onChange={(e) => setFormData({ ...formData, event_date: e.target.value })} />
              </div>
            </div>
          )}

          {/* STEP 2 — Guests */}
          {step === 2 && (
            <div className="space-y-8">
              <div>
                <label className="block text-gray-900 font-semibold mb-1">Expected guests</label>
                <p className="text-sm text-gray-600 mb-3">Optional — names so guests can see who else is coming.</p>
                <div className="flex gap-2 mb-3">
                  <input type="text" placeholder="e.g., Sarah Jones" className={inputCls}
                    value={guestInput} onChange={(e) => setGuestInput(e.target.value)} onKeyPress={handleGuestKeyPress} />
                  <button type="button" onClick={handleAddGuest} className="px-4 py-2 bg-gray-200 text-gray-900 font-semibold rounded-lg hover:bg-gray-300">Add</button>
                </div>
                {formData.expected_guests.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {formData.expected_guests.map((guest, index) => (
                      <span key={index} className="inline-flex items-center gap-2 bg-brand-100 text-brand-700 px-3 py-1 rounded-full text-sm">
                        {guest}
                        <button type="button" onClick={() => handleRemoveGuest(index)} className="text-brand-600 hover:text-brand-700 font-bold" aria-label={`Remove ${guest}`}>×</button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-gray-900 font-semibold mb-1">🤖 Invite AI personas</label>
                <p className="text-sm text-gray-600 mb-3">Optional — they post live comments and leave reviews with personality. Pick one, give them a name.</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
                  {PERSONAS.map(p => (
                    <button type="button" key={p.type} onClick={() => setAiPersonaType(p.type)}
                      className={`text-left rounded-lg border p-3 transition-colors ${aiPersonaType === p.type ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-200' : 'border-gray-200 hover:border-brand-200'}`}>
                      <div className="text-xl">{p.emoji}</div>
                      <div className="text-sm font-semibold text-gray-900">{p.label}</div>
                      <div className="text-xs text-gray-500">{p.blurb}</div>
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input type="text" placeholder="Name them, e.g. Aunt Susan" className={inputCls}
                    value={aiPersonaName} onChange={(e) => setAiPersonaName(e.target.value)} />
                  <button type="button" onClick={handleAddAIGuest} disabled={!aiPersonaName.trim()}
                    className="px-4 py-2 bg-brand-600 text-white font-semibold rounded-lg hover:bg-brand-700 disabled:bg-gray-300 disabled:cursor-not-allowed whitespace-nowrap">Invite</button>
                </div>
                {formData.ai_guests.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {formData.ai_guests.map((aiGuest, index) => (
                      <span key={index} className="inline-flex items-center gap-2 bg-brand-100 text-brand-700 px-3 py-1 rounded-full text-sm">
                        🤖 {aiGuest.ai_persona_name} ({aiGuest.ai_persona_type})
                        <button type="button" onClick={() => handleRemoveAIGuest(index)} className="text-brand-600 hover:text-brand-700 font-bold" aria-label="Remove AI guest">×</button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 3 — Ratings */}
          {step === 3 && (
            <div>
              <label className="block text-gray-900 font-semibold mb-1">Rating categories</label>
              <p className="text-sm text-gray-600 mb-4">What guests rate (2–8). Expand a category to customize its 1–5 labels.</p>
              <div className="space-y-3 mb-4">
                {formData.categories.map((cat, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-3 bg-gray-50">
                    <div className="flex gap-3 items-center">
                      <input type="text" value={cat.category_emoji} onChange={(e) => handleUpdateCategoryEmoji(index, e.target.value)}
                        placeholder="emoji" className="w-14 px-2 py-2 border rounded text-center text-gray-900" maxLength={2} />
                      <input type="text" value={cat.category_name} onChange={(e) => handleUpdateCategoryName(index, e.target.value)}
                        placeholder="Category name" className="flex-1 px-3 py-2 border rounded text-gray-900" />
                      {formData.categories.length > 2 && (
                        <button type="button" onClick={() => handleRemoveCategory(index)}
                          className="px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg" aria-label={`Remove ${cat.category_name}`}>✕</button>
                      )}
                    </div>
                    <details className="mt-2">
                      <summary className="text-sm font-medium text-gray-600 cursor-pointer hover:text-brand-600">Customize 1–5 labels</summary>
                      <div className="mt-2 space-y-2 pl-2">
                        {[1, 2, 3, 4, 5].map(level => (
                          <div key={level} className="flex items-center gap-2">
                            <span className="text-sm text-gray-500 w-8">{level}★</span>
                            <input type="text" value={cat.scale_labels?.[String(level)] || ''}
                              onChange={(e) => handleUpdateCategoryScale(index, String(level), e.target.value)}
                              placeholder={['Terrible', 'Poor', 'Good', 'Great', 'Amazing'][level - 1]}
                              className="flex-1 px-3 py-1.5 border border-gray-300 rounded text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-500" />
                          </div>
                        ))}
                      </div>
                    </details>
                  </div>
                ))}
              </div>
              {formData.categories.length < 8 ? (
                <div className="flex gap-2">
                  <input type="text" value={newCategoryEmoji} onChange={(e) => setNewCategoryEmoji(e.target.value)} placeholder="emoji" className="w-14 px-2 py-2 border rounded text-center text-gray-900" maxLength={2} />
                  <input type="text" value={newCategoryName} onChange={(e) => setNewCategoryName(e.target.value)} placeholder="Add a category…" className="flex-1 px-3 py-2 border rounded text-gray-900" />
                  <button type="button" onClick={handleAddCategory} disabled={!newCategoryName.trim()}
                    className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:bg-gray-400 font-semibold">Add</button>
                </div>
              ) : (
                <p className="text-sm text-gray-500 italic">Maximum 8 categories reached</p>
              )}
            </div>
          )}

          {/* STEP 4 — Review */}
          {step === 4 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-gray-900">Review &amp; create</h2>
              <dl className="divide-y divide-gray-100">
                <div className="py-2 flex justify-between gap-4">
                  <dt className="text-gray-500">Title</dt><dd className="text-gray-900 font-medium text-right">{formData.title}</dd>
                </div>
                <div className="py-2 flex justify-between gap-4">
                  <dt className="text-gray-500">When</dt><dd className="text-gray-900 text-right">{formData.event_date ? new Date(formData.event_date).toLocaleString() : '—'}</dd>
                </div>
                {formData.description && (
                  <div className="py-2 flex justify-between gap-4">
                    <dt className="text-gray-500">Description</dt><dd className="text-gray-900 text-right">{formData.description}</dd>
                  </div>
                )}
                <div className="py-2 flex justify-between gap-4">
                  <dt className="text-gray-500">Expected guests</dt>
                  <dd className="text-gray-900 text-right">{formData.expected_guests.length ? formData.expected_guests.join(', ') : 'None'}</dd>
                </div>
                <div className="py-2 flex justify-between gap-4">
                  <dt className="text-gray-500">AI personas</dt>
                  <dd className="text-gray-900 text-right">{formData.ai_guests.length ? formData.ai_guests.map(a => a.ai_persona_name).join(', ') : 'None'}</dd>
                </div>
                <div className="py-2 flex justify-between gap-4">
                  <dt className="text-gray-500">Categories</dt>
                  <dd className="text-gray-900 text-right">{formData.categories.map(c => `${c.category_emoji} ${c.category_name}`).join(', ')}</dd>
                </div>
              </dl>
            </div>
          )}

          {/* Nav buttons */}
          <div className="flex items-center justify-between mt-8 pt-5 border-t">
            <button type="button" onClick={back} disabled={step === 1}
              className="px-5 py-2.5 rounded-lg font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-0 disabled:cursor-default">← Back</button>
            {step < 4 ? (
              <button type="button" onClick={next}
                className="px-6 py-2.5 bg-brand-600 text-white rounded-lg font-semibold hover:bg-brand-700">Next →</button>
            ) : (
              <button type="button" onClick={handleCreateEvent} disabled={loading}
                className="px-6 py-2.5 bg-brand-600 text-white rounded-lg font-semibold hover:bg-brand-700 disabled:bg-gray-400">
                {loading ? 'Creating…' : 'Create event 🎉'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

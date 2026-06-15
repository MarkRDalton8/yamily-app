// Centralized API configuration + auth helpers
export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

// --- Token / user storage -------------------------------------------------
export function getToken() {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('token')
}

export function getUser() {
  if (typeof window === 'undefined') return null
  const raw = localStorage.getItem('user')
  try {
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function setAuth(data) {
  // data = { access_token, user_id, email, name, user_type }
  localStorage.setItem('token', data.access_token)
  localStorage.setItem(
    'user',
    JSON.stringify({
      id: data.user_id, // app reads `user.id` (host/ownership checks); keep both
      user_id: data.user_id,
      email: data.email,
      name: data.name,
      user_type: data.user_type,
    })
  )
}

export function clearAuth() {
  if (typeof window === 'undefined') return
  localStorage.removeItem('token')
  localStorage.removeItem('user')
}

// --- Fetch wrapper --------------------------------------------------------
// Attaches the bearer token and, on a 401, clears the stale session and sends
// the user to login with a clear "session expired" signal (instead of the old
// behavior where an invalid/expired token left the UI in a broken half-logged-in
// state that looked like the account had vanished).
export async function apiFetch(path, options = {}) {
  const token = getToken()
  const headers = { ...(options.headers || {}) }
  if (token) headers['Authorization'] = `Bearer ${token}`

  const url = path.startsWith('http') ? path : `${API_URL}${path}`
  const res = await fetch(url, { ...options, headers })

  if (res.status === 401) {
    clearAuth()
    if (typeof window !== 'undefined') {
      const onLogin = window.location.pathname.startsWith('/login')
      if (!onLogin) window.location.href = '/login?expired=1'
    }
  }
  return res
}

// --- Sliding session ------------------------------------------------------
// Called on app load (see Navbar): if the current token is still valid the
// backend hands back a fresh one, so active users keep a rolling 7-day window
// and are not abruptly logged out. Silently no-ops if not logged in / expired.
export async function refreshSession() {
  const token = getToken()
  if (!token) return false
  try {
    const res = await fetch(`${API_URL}/refresh`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) {
      if (res.status === 401) clearAuth()
      return false
    }
    const data = await res.json()
    setAuth(data)
    return true
  } catch {
    return false
  }
}

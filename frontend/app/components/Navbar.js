'use client'
// IMPORTS - Tools we need
import { useState, useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { getUser, clearAuth, refreshSession } from '../lib/api'

export default function Navbar() {
  // ROUTING - Navigate between pages and get current path
  const router = useRouter()
  const pathname = usePathname()

  // STATE - Track logged-in user and user type
  const [user, setUser] = useState(null)
  const [userType, setUserType] = useState('attendee')

  // EFFECT - Check if user is logged in when navbar loads or route changes
  useEffect(() => {
    const userData = getUser()
    if (userData) {
      setUser(userData)
      setUserType(userData.user_type || 'attendee')
    } else {
      setUser(null)
    }
  }, [pathname]) // Re-check when route changes

  // EFFECT - Sliding session: refresh the token once on app load so active
  // users keep a rolling window and aren't abruptly logged out.
  useEffect(() => {
    refreshSession().then((ok) => {
      if (ok) {
        const refreshed = getUser()
        if (refreshed) {
          setUser(refreshed)
          setUserType(refreshed.user_type || 'attendee')
        }
      }
    })
  }, [])

  // FUNCTION - Handle logout
  const handleLogout = () => {
    clearAuth()
    setUser(null)
    router.push('/')
  }

  return (
    <nav className="bg-white shadow-sm border-b">
      <div className="max-w-6xl mx-auto px-4 py-4">
        <div className="flex justify-between items-center">
          {/* Logo - links to My Events if logged in, otherwise homepage */}
          <a href={user ? "/my-events" : "/"} className="flex items-center gap-1.5 text-2xl font-extrabold text-gray-900">
            <span className="text-brand-600">●</span> Yamily
          </a>
          
          {/* Navigation Links - Changes based on login state */}
          <div className="flex items-center gap-4">
            {/* Show these links when NOT logged in */}
            {!user && (
              <>
                <a href="/login" className="text-gray-600 hover:text-gray-900">
                  Login
                </a>
                <a 
                  href="/register" 
                  className="bg-brand-600 text-white px-4 py-2 rounded-lg hover:bg-brand-700 font-semibold"
                >
                  Sign Up
                </a>
              </>
            )}
            
            {/* Show these links when logged in */}
            {user && (
              <>
                <a href="/my-events" className="text-gray-600 hover:text-gray-900">
                  My Events
                </a>
                {/* Only show Create Event for hosts */}
                {userType === 'host' && (
                  <a href="/events" className="text-gray-600 hover:text-gray-900">
                    Create Event
                  </a>
                )}
                <a href="/join" className="text-gray-600 hover:text-gray-900">
                  Join Event
                </a>
                
                {/* User info and logout */}
                <div className="flex items-center gap-3 pl-4 border-l">
                  <span className="text-gray-700">
                    👋 {user.name}
                  </span>
                  <button
                    onClick={handleLogout}
                    className="text-gray-600 hover:text-gray-900 underline"
                  >
                    Logout
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}
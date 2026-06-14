import { describe, it, expect, beforeEach } from 'vitest'
import { API_URL, getToken, getUser, setAuth, clearAuth } from './api'

describe('api auth helpers', () => {
  beforeEach(() => localStorage.clear())

  it('defaults API_URL to localhost', () => {
    expect(API_URL).toBe('http://localhost:8000')
  })

  it('getToken returns null when nothing stored', () => {
    expect(getToken()).toBeNull()
  })

  it('setAuth stores token + user, getUser parses it', () => {
    setAuth({ access_token: 'abc', user_id: 1, email: 'a@b.com', name: 'A', user_type: 'host' })
    expect(getToken()).toBe('abc')
    expect(getUser()).toMatchObject({ email: 'a@b.com', user_type: 'host' })
  })

  it('clearAuth removes token + user', () => {
    setAuth({ access_token: 'abc', user_id: 1, email: 'a@b.com', name: 'A', user_type: 'host' })
    clearAuth()
    expect(getToken()).toBeNull()
    expect(getUser()).toBeNull()
  })

  it('getUser tolerates corrupt JSON', () => {
    localStorage.setItem('user', '{not json')
    expect(getUser()).toBeNull()
  })
})

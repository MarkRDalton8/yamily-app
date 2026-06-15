import { describe, it, expect } from 'vitest'
import { statusBadge } from './eventStatus'

describe('statusBadge', () => {
  it('maps upcoming to "Not started"', () => {
    expect(statusBadge('upcoming').label).toBe('Not started')
  })
  it('maps live to "In progress" (green)', () => {
    expect(statusBadge('live').label).toBe('In progress')
    expect(statusBadge('live').cls).toContain('green')
  })
  it('maps ended to "Ended"', () => {
    expect(statusBadge('ended').label).toBe('Ended')
  })
  it('falls back to "Not started" for unknown/missing status', () => {
    expect(statusBadge(undefined).label).toBe('Not started')
    expect(statusBadge('bogus').label).toBe('Not started')
  })
})

import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import Rating from './Rating'
import RatingBars from './RatingBars'

describe('Rating', () => {
  it('exposes an accessible "out of 5" label', () => {
    render(<Rating value={4} />)
    expect(screen.getByLabelText('4 out of 5')).toBeInTheDocument()
  })
  it('renders the numeric value and count when asked', () => {
    render(<Rating value={4.2} showValue count={12} />)
    expect(screen.getByText('4.2')).toBeInTheDocument()
    expect(screen.getByText('(12)')).toBeInTheDocument()
  })
})

describe('RatingBars', () => {
  it('renders a distribution and shows the empty state when no reviews', () => {
    const { rerender } = render(<RatingBars counts={{ 5: 10, 4: 3 }} />)
    expect(screen.getByLabelText('Rating distribution')).toBeInTheDocument()
    rerender(<RatingBars counts={{}} />)
    expect(screen.getByText(/No reviews yet/i)).toBeInTheDocument()
  })
})

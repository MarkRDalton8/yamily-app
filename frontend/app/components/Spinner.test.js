import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import Spinner from './Spinner'

describe('Spinner', () => {
  it('renders the default label', () => {
    render(<Spinner />)
    expect(screen.getByText('Loading...')).toBeInTheDocument()
  })

  it('renders a custom label and is announced to screen readers', () => {
    render(<Spinner label="Loading event recap..." />)
    expect(screen.getByText('Loading event recap...')).toBeInTheDocument()
    expect(screen.getByRole('status')).toBeInTheDocument()
  })
})

import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import SupportSection from './SupportSection'

describe('SupportSection', () => {
  it('renders the "cheaper than therapy" copy in full variant', () => {
    render(<SupportSection variant="full" />)
    expect(screen.getByText(/Cheaper Than Family Therapy/i)).toBeInTheDocument()
  })

  it('links to Ko-fi with a safe rel and external target', () => {
    render(<SupportSection variant="full" />)
    const link = screen.getByRole('link', { name: /support yamily/i })
    expect(link).toHaveAttribute('href', expect.stringContaining('ko-fi.com/'))
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(link).toHaveAttribute('target', '_blank')
  })

  it('renders a compact variant', () => {
    render(<SupportSection variant="compact" />)
    expect(screen.getByRole('link', { name: /support yamily/i })).toBeInTheDocument()
  })
})

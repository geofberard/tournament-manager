import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { AdminPageTitle } from './AdminPageTitle'

describe('AdminPageTitle', () => {
  afterEach(cleanup)

  it('renders a standalone page heading', () => {
    render(<AdminPageTitle title="Classements" />)
    expect(screen.getByRole('heading', { level: 1, name: 'Classements' })).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('renders the optional icon as decoration', () => {
    render(<AdminPageTitle title="Équipes" icon={<svg data-testid="team-icon" />} />)
    expect(screen.getByTestId('team-icon').closest('[aria-hidden="true"]')).not.toBeNull()
    expect(screen.getByRole('heading', { name: 'Équipes' })).toBeInTheDocument()
  })

  it('keeps the count and actions separate from the heading even when the count is zero', () => {
    render(<AdminPageTitle title="Équipes" count={0} actions={<button>Ajouter</button>} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Équipes' })).toBeInTheDocument()
    expect(screen.getByText('0')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ajouter' })).toBeInTheDocument()
  })
})

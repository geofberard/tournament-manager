import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { LoginLayout } from './LoginLayout'

describe('LoginLayout', () => {
  afterEach(cleanup)

  it.each([
    { variant: 'team', label: 'SCUF VOLLEY', title: 'Espace équipe' },
    { variant: 'admin', label: 'ORGANISATION', title: 'Connexion admin' },
  ] as const)('renders the banner, heading and form for $variant', ({ variant, label, title }) => {
    render(<LoginLayout variant={variant}>Formulaire</LoginLayout>)

    expect(screen.getByText('Tournois')).toBeInTheDocument()
    expect(screen.getByAltText('SCUF')).toBeInTheDocument()
    expect(screen.getByText(label)).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(title)
    expect(screen.getByText('Formulaire')).toBeInTheDocument()
  })
})

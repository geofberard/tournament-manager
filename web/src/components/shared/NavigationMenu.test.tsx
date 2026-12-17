import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ThemeProvider, createTheme } from '@mui/material'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NavigationMenu } from './NavigationMenu'

describe('NavigationMenu', () => {
  afterEach(() => {
    cleanup()
  })

  it('should render title, pages and action button from props', () => {
    const onNavigate = vi.fn()
    render(
      <ThemeProvider theme={createTheme()}>
        <NavigationMenu
          title="Espace équipe"
          subtitle="Tigres"
          currentPath="/results"
          onNavigate={onNavigate}
          onActionClick={vi.fn()}
          actionLabel="Changer d'équipe"
          pages={[
            { label: 'Resultats', path: '/results' },
            { label: 'Matchs', path: '/games' },
          ]}
        />
      </ThemeProvider>,
    )

    // THEN
    expect(screen.getByText('Espace équipe')).toBeInTheDocument()
    expect(screen.getByText('Tigres')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: "Changer d'équipe" })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Resultats', current: 'page' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Matchs' }))
    expect(onNavigate).toHaveBeenCalledWith('/games')
  })
})

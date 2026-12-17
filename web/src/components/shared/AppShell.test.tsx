import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ThemeProvider, createTheme } from '@mui/material'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { adminRoutes, ADMIN_GAMES_PATH, ADMIN_RESULTS_PATH, teamRoutes, TEAM_RESULTS_PATH, TEAM_TERRAINS_PATH } from '../../app/routes'
import { mockScreenWidth } from '../../test/publicFixtures'
import { AppShell } from './AppShell'

describe('AppShell', () => {
  afterEach(() => {
    cleanup()
  })

  it('should render the shared menu and page content', () => {
    // WHEN
    render(
      <ThemeProvider theme={createTheme()}>
        <AppShell
          title="Espace équipe"
          subtitle="Tigres"
          pages={[
            { label: 'Resultats', path: '/results' },
            { label: 'Matchs', path: '/games' },
          ]}
          currentPath="/results"
          onNavigate={vi.fn()}
          actionLabel="Changer d'équipe"
          onActionClick={vi.fn()}
        >
          <div>Contenu de page</div>
        </AppShell>
      </ThemeProvider>,
    )

    // THEN
    expect(screen.getByText('Espace équipe')).toBeInTheDocument()
    expect(screen.getByText('Contenu de page')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: "Changer d'équipe" })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Resultats' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Matchs' })).toBeInTheDocument()
  })

  it.each([false, true])('should place team navigation in the correct area (desktop: %s)', (desktop) => {
    mockScreenWidth(desktop)
    const onNavigate = vi.fn()
    render(
      <ThemeProvider theme={createTheme()}>
        <AppShell
          title="Espace équipe"
          pages={teamRoutes}
          currentPath={TEAM_RESULTS_PATH}
          onNavigate={onNavigate}
          actionLabel="Changer d'équipe"
          onActionClick={vi.fn()}
        >
          Contenu de page
        </AppShell>
      </ThemeProvider>,
    )

    const nav = screen.getByRole('navigation', { name: 'Espace équipe' })
    expect(screen.getByRole('banner').contains(nav)).toBe(desktop)
    expect(screen.getByRole('button', { name: 'Résultats', current: 'page' })).toBeInTheDocument()
    if (!desktop) {
      expect(screen.queryByRole('button', { name: 'Ouvrir le menu' })).not.toBeInTheDocument()
      expect(screen.getByTestId('active-tab-indicator')).toHaveStyle({ transform: 'translateX(100%)' })
    }
    fireEvent.click(screen.getByRole('button', { name: 'Plan' }))
    expect(onNavigate).toHaveBeenCalledWith(TEAM_TERRAINS_PATH)
  })

  it('should expose all five admin sections on mobile', () => {
    mockScreenWidth(false)
    const onNavigate = vi.fn()
    render(
      <AppShell
        title="Zone admin"
        pages={adminRoutes}
        currentPath={ADMIN_GAMES_PATH}
        onNavigate={onNavigate}
        actionLabel="Se déconnecter"
        onActionClick={vi.fn()}
      >
        Contenu de page
      </AppShell>,
    )

    const nav = screen.getByRole('navigation', { name: 'Zone admin' })
    expect(screen.getByRole('banner')).not.toContainElement(nav)
    expect(nav.querySelectorAll('button')).toHaveLength(5)
    expect(screen.getByRole('button', { name: 'Matchs', current: 'page' })).toBeInTheDocument()
    expect(screen.getByTestId('active-tab-indicator')).toHaveStyle({ transform: 'translateX(200%)' })
    fireEvent.click(screen.getByRole('button', { name: 'Classement' }))
    expect(onNavigate).toHaveBeenCalledWith(ADMIN_RESULTS_PATH)
  })
})

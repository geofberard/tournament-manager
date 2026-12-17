import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TEAM_HOME_PATH, teamRoutes } from '../../app/routes'
import { FloatingNavigation } from './FloatingNavigation'

describe('FloatingNavigation', () => {
  afterEach(cleanup)

  it('should show all sections without highlighting one on the team home page', () => {
    render(
      <FloatingNavigation
        label="Espace équipe"
        pages={teamRoutes}
        currentPath={TEAM_HOME_PATH}
        onNavigate={vi.fn()}
      />,
    )

    const nav = within(screen.getByRole('navigation', { name: 'Espace équipe' }))
    for (const { label } of teamRoutes) {
      expect(nav.getByRole('button', { name: label })).not.toHaveAttribute('aria-current')
    }
    expect(screen.getByTestId('active-tab-indicator')).not.toBeVisible()
  })
})

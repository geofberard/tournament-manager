import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import type { Game } from '../../services/gamesService'
import { AdminCourtRow } from './AdminCourtRow'

it('keeps a finished court visible with full progress and no expansion control', () => {
  const game: Game = {
    id: 'game-1',
    court: 'Central',
    status: 'completed',
    phase: { id: 'phase-1', type: 'POOL', name: 'Poule A', order: 1 },
    contestants: new Set(),
    score: { pointsByTeam: {} },
  }
  render(<AdminCourtRow schedule={{ court: game.court, currentGame: null, upcomingGames: [], completedGames: [game] }} />)

  expect(screen.getByText('Libre')).toBeInTheDocument()
  expect(screen.getByText('Programme terminé')).toBeInTheDocument()
  expect(screen.getByRole('progressbar', { name: 'Matchs terminés sur Central' })).toHaveAttribute('aria-valuenow', '100')
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
})

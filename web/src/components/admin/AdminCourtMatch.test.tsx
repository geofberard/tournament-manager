import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import type { Game } from '../../services/gamesService'
import { AdminCourtMatch } from './AdminCourtMatch'

it('stacks teams in the summary and keeps the full matchup in the expanded schedule', () => {
  const game: Game = {
    id: 'game-1',
    court: 'Central',
    status: 'scheduled',
    phase: { id: 'phase-1', type: 'POOL', name: 'Poule A', order: 1 },
    contestants: [{ team: { id: 'a', name: 'Aigles' } }, { team: { id: 'b', name: 'Lions' } }],
    referee: { id: 'c', name: 'Panthères' },
    score: { pointsByTeam: {} },
  }

  const { rerender } = render(<AdminCourtMatch game={game} label="À suivre" />)
  expect(screen.getByText('Aigles')).toHaveStyle({ display: 'block' })
  expect(screen.getByText('Lions')).toHaveStyle({ display: 'block' })
  expect(screen.getByText('Arbitre : Panthères')).toBeInTheDocument()

  rerender(<AdminCourtMatch game={game} />)
  expect(screen.getByText('Aigles vs Lions')).toBeInTheDocument()
  expect(screen.getByText('Arbitre : Panthères')).toBeInTheDocument()
})

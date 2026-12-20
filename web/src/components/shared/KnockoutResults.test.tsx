import { cleanup, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { GameStatus } from '../../generated/api-client'
import { useGames } from '../../hooks/useGames'
import type { Phase } from '../../services/apiClient'
import { KnockoutResults } from './KnockoutResults'

vi.mock('../../hooks/useGames', () => ({ useGames: vi.fn() }))

afterEach(cleanup)

it('shows scheduled matches and their details even when teams are undetermined', () => {
  const phase: Phase = { id: 'main', name: 'Principale', order: 1, type: 'BRACKET' }
  const otherPhase: Phase = { id: 'other', name: 'Consolante', order: 2, type: 'BRACKET' }
  const currentTeam = { id: 'team-1', name: 'Tigres' }
  const time = new Date('2100-01-01T10:00:00Z')
  vi.mocked(useGames).mockReturnValue({
    games: [
      { id: 'game-1', phase, court: 'Terrain 1', status: GameStatus.Scheduled, time, score: { pointsByTeam: {} }, contestants: new Set() },
      { id: 'game-2', phase: otherPhase, court: 'Terrain 2', status: GameStatus.Scheduled, time, score: { pointsByTeam: {} }, contestants: new Set([currentTeam]) },
    ],
    isLoading: false,
    errorMessage: null,
  })

  render(
    <MemoryRouter>
      <KnockoutResults
        brackets={[{ phase, rounds: [] }, { phase: otherPhase, rounds: [] }]}
        currentTeam={currentTeam}
        showAllResults
      />
    </MemoryRouter>,
  )

  const mainBracket = within(screen.getByRole('region', { name: 'Principale' }))
  const otherBracket = within(screen.getByRole('region', { name: 'Consolante' }))
  const mainMatch = within(mainBracket.getByRole('article'))
  const otherMatch = within(otherBracket.getByRole('article'))

  expect(mainMatch.getByText('Planifié')).toBeInTheDocument()
  expect(mainMatch.getAllByText('À déterminer')).toHaveLength(2)
  expect(mainMatch.getByText('Terrain 1')).toBeInTheDocument()
  expect(otherMatch.getByText('Tigres')).toBeInTheDocument()
  expect(otherMatch.getByText('Terrain 2')).toBeInTheDocument()
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
})

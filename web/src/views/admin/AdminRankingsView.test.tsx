import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ThemeProvider, createTheme } from '@mui/material'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminRankingsView } from './AdminRankingsView'
import { GameStatus } from '../../generated/api-client'
import { useGames } from '../../hooks/useGames'
import type { Phase } from '../../services/apiClient'
import * as usePhasesModule from '../../hooks/usePhases'

vi.mock('../../hooks/useGames', () => ({ useGames: vi.fn() }))
vi.mock('../../hooks/usePhases', () => ({ usePhases: vi.fn() }))
vi.mock('../../components/shared/PhaseRankingCard', () => ({
  PhaseRankingCard: ({ extended, phase }: { extended?: boolean, phase: { id: string } }) =>
    <div>PhaseRankingCard {phase.id} {extended ? 'étendu' : 'simple'}</div>,
}))

const usePhasesMock = vi.mocked(usePhasesModule.usePhases)

const renderView = () => render(
  <ThemeProvider theme={createTheme()}>
    <MemoryRouter>
      <AdminRankingsView />
    </MemoryRouter>
  </ThemeProvider>,
)

describe('AdminRankingsView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useGames).mockReturnValue({ games: [], isLoading: false, errorMessage: null })
  })
  afterEach(() => cleanup())

  it('should select the last root phase by default and display rankings after switching tabs', () => {
    usePhasesMock.mockReturnValue({
      errorMessage: null,
      isLoading: false,
      phases: [
        { id: 'phase-1', name: 'Brassage', order: 1 },
        { id: 'phase-1-a', parentId: 'phase-1', name: 'Poule A', order: 1, type: 'POOL' },
        { id: 'phase-1-b-parent', parentId: 'phase-1', name: 'Niveau intermediaire', order: 2 },
        { id: 'phase-1-b', parentId: 'phase-1-b-parent', name: 'Poule B', order: 1, type: 'POOL' },
        { id: 'phase-2', name: 'Finales', order: 2, type: 'BRACKET' },
      ],
    })
    renderView()

    expect(screen.getByRole('heading', { name: 'Classements' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Brassage' })).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'Poule A' })).not.toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Finales' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('region', { name: 'Finales' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: 'Brassage' }))

    expect(screen.getByText('PhaseRankingCard phase-1-a étendu')).toBeInTheDocument()
    expect(screen.getByText('PhaseRankingCard phase-1-b étendu')).toBeInTheDocument()
    expect(screen.getByRole('switch', { name: 'Classement global' })).not.toBeChecked()

    fireEvent.click(screen.getByRole('tab', { name: 'Finales' }))
    expect(screen.getByRole('region', { name: 'Finales' })).toBeInTheDocument()
  })

  it('shows knockout results and match details without a team selection', () => {
    const root: Phase = { id: 'finals', name: 'Phase finale', order: 2 }
    const bracket: Phase = { id: 'main', name: 'Principale', order: 1, parentId: root.id, type: 'BRACKET' }
    const semis: Phase = { id: 'semis', name: 'Demi-finales', order: 1, parentId: bracket.id }
    const final: Phase = { id: 'final', name: 'Finale', order: 2, parentId: bracket.id }

    usePhasesMock.mockReturnValue({
      errorMessage: null,
      isLoading: false,
      phases: [root, bracket, final, semis],
    })
    vi.mocked(useGames).mockReturnValue({
      games: [{
        id: 'final-match',
        phase: final,
        court: 'Terrain central',
        status: GameStatus.Completed,
        contestants: [
          { team: { id: 'team-1', name: 'Tigres' } },
          { team: { id: 'team-2', name: 'Lions' } },
        ],
        score: { pointsByTeam: { 'team-1': 21, 'team-2': 18 } },
      }],
      isLoading: false,
      errorMessage: null,
    })

    renderView()

    const results = within(screen.getByRole('region', { name: 'Principale' }))
    expect(results.getAllByRole('heading', { level: 3 }).map((round) => round.textContent))
      .toEqual(['Demi-finales', 'Finale'])
    expect(screen.queryByRole('switch', { name: 'Classement global' })).not.toBeInTheDocument()
    expect(results.queryByRole('button')).not.toBeInTheDocument()
    const details = within(results.getByRole('article'))
    expect(details.getByText('Terrain central')).toBeInTheDocument()
    expect(details.getByText('21')).toBeInTheDocument()
    expect(details.getByText('18')).toBeInTheDocument()
  })

  it('should display the selected root phase ranking when global ranking is requested', () => {
    usePhasesMock.mockReturnValue({
      errorMessage: null,
      isLoading: false,
      phases: [
        { id: 'phase-1', name: 'Brassage', order: 1 },
        { id: 'phase-1-a', parentId: 'phase-1', name: 'Poule A', order: 1, type: 'POOL' },
        { id: 'phase-1-b', parentId: 'phase-1', name: 'Poule B', order: 2, type: 'POOL' },
      ],
    })

    renderView()

    fireEvent.click(screen.getByRole('switch', { name: 'Classement global' }))

    expect(screen.queryByText('PhaseRankingCard phase-1-a étendu')).not.toBeInTheDocument()
    expect(screen.queryByText('PhaseRankingCard phase-1-b étendu')).not.toBeInTheDocument()
    expect(screen.getByText('PhaseRankingCard phase-1 étendu')).toBeInTheDocument()
  })

  it('should display an empty state when no phase exists', () => {
    usePhasesMock.mockReturnValue({ errorMessage: null, isLoading: false, phases: [] })
    renderView()

    expect(screen.getByText("Aucune phase n'est disponible pour le moment.")).toBeInTheDocument()
  })
})

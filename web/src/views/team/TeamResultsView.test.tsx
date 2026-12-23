import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { ThemeProvider, createTheme } from '@mui/material'
import { MemoryRouter } from 'react-router-dom'
import { SWRConfig } from 'swr'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TeamResultsView } from './TeamResultsView'
import { GameStatus } from '../../generated/api-client'
import { useGames } from '../../hooks/useGames'
import type { Phase } from '../../services/apiClient'
import type { Game } from '../../services/gamesService'
import * as usePhasesModule from '../../hooks/usePhases'
import * as statisticsService from '../../services/statisticsService'

vi.mock('../../hooks/useGames', () => ({ useGames: vi.fn() }))

vi.mock('../../hooks/usePhases', () => ({
  usePhases: vi.fn(),
}))

vi.mock('../../services/statisticsService', () => ({
  getPhaseStatistics: vi.fn(),
  listPhasesStatistics: vi.fn(),
}))

const usePhasesMock = vi.mocked(usePhasesModule.usePhases)
const getPhaseStatisticsMock = vi.mocked(statisticsService.getPhaseStatistics)
const listPhasesStatisticsMock = vi.mocked(statisticsService.listPhasesStatistics)

const renderView = () => render(
  <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
    <ThemeProvider theme={createTheme()}>
      <MemoryRouter>
        <TeamResultsView currentTeam={{ id: 'team-2', name: 'Tigres' }} />
      </MemoryRouter>
    </ThemeProvider>
  </SWRConfig>,
)

describe('TeamResultsView', () => {
  beforeEach(() => {
    vi.mocked(useGames).mockReturnValue({ games: [], errorMessage: null, isLoading: false })
    getPhaseStatisticsMock.mockResolvedValue({
      completionRate: 0,
      gameCount: 0,
      teams: [],
      teamStats: [],
    })
    listPhasesStatisticsMock.mockResolvedValue([])
  })

  afterEach(() => {
    vi.clearAllMocks()
    cleanup()
  })

  it('should render the team results page with tabs, details and rankings', async () => {
    // GIVEN
    usePhasesMock.mockReturnValue({
      errorMessage: null,
      isLoading: false,
      phases: [
        {
          id: 'phase-1',
          name: 'Brassage',
          details: 'Premier paragraphe.\n\nSecond paragraphe.',
          order: 1,
        },
        {
          id: 'phase-1-a-parent',
          parentId: 'phase-1',
          name: 'Matin',
          order: 1,
        },
        {
          id: 'phase-1-a',
          parentId: 'phase-1-a-parent',
          name: 'Poule A',
          order: 1,
          type: 'POOL',
        },
      ],
    })
    listPhasesStatisticsMock.mockResolvedValue([{
      completionRate: 1,
      gameCount: 1,
      teams: [
        { id: 'team-1', name: 'Aigles' },
        { id: 'team-2', name: 'Tigres' },
      ],
      teamStats: [{
        contestant: { id: 'team-2', name: 'Tigres' },
        played: 1, won: 1, drawn: 0, lost: 0, score: 3,
        pointsFor: 21, pointsAgainst: 10, pointsDiff: 11,
      }],
    }])

    // WHEN
    renderView()

    // THEN
    expect(screen.getByRole('heading', { name: 'Résultats' })).toBeInTheDocument()
    expect(screen.queryByText('Bienvenue Tigres')).not.toBeInTheDocument()
    expect(screen.getByRole('tablist', { name: 'Phases du tournoi' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Brassage' })).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'Poule A' })).not.toBeInTheDocument()
    expect(screen.getByText('Premier paragraphe.')).toBeInTheDocument()
    expect(screen.getByText('Second paragraphe.')).toBeInTheDocument()
    expect(await screen.findByText('Poule A')).toBeInTheDocument()
    expect(getPhaseStatisticsMock).not.toHaveBeenCalled()
    expect(screen.getByRole('row', { name: /1 Tigres 1 1 0 0 3/ })).toHaveClass('Mui-selected')
  })

  it('should switch between current team results and every result', async () => {
    // GIVEN
    usePhasesMock.mockReturnValue({
      errorMessage: null,
      isLoading: false,
      phases: [
        { id: 'phase-1', name: 'Brassage', order: 1 },
        { id: 'phase-1-a', parentId: 'phase-1', name: 'Poule A', order: 1, type: 'POOL' },
        { id: 'phase-1-b', parentId: 'phase-1', name: 'Poule B', order: 2, type: 'POOL' },
      ],
    })
    listPhasesStatisticsMock.mockResolvedValue([
      {
        completionRate: 1,
        gameCount: 1,
        teams: [{ id: 'team-2', name: 'Tigres' }],
        teamStats: [],
      },
      {
        completionRate: 1,
        gameCount: 1,
        teams: [{ id: 'team-3', name: 'Lions' }],
        teamStats: [],
      },
    ])

    // WHEN
    renderView()

    // THEN
    expect(await screen.findByText('Poule A')).toBeInTheDocument()
    expect(screen.queryByText('Poule B')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('switch', { name: 'Tous les résultats' }))

    expect(screen.getByText('Poule A')).toBeInTheDocument()
    expect(screen.getByText('Poule B')).toBeInTheDocument()
  })

  it('should select the last root phase by default', () => {
    // GIVEN
    usePhasesMock.mockReturnValue({
      errorMessage: null,
      isLoading: false,
      phases: [
        { id: 'phase-1', name: 'Brassage', details: 'Details du brassage', order: 1 },
        { id: 'phase-1-a', parentId: 'phase-1', name: 'Poule A', order: 1, type: 'POOL' },
        { id: 'phase-2', name: 'Finales', details: 'Details des finales', order: 2, type: 'BRACKET' },
      ],
    })
    // WHEN
    renderView()

    // THEN
    expect(screen.getByRole('tab', { name: 'Finales' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText('Details des finales')).toBeInTheDocument()
    expect(screen.queryByText('Details du brassage')).not.toBeInTheDocument()
  })

  it('should omit the details panel when the phase has no details', () => {
    // GIVEN
    usePhasesMock.mockReturnValue({
      errorMessage: null,
      isLoading: false,
      phases: [{ id: 'phase-1', name: 'Brassage', order: 1, type: 'POOL' }],
    })
    // WHEN
    renderView()

    // THEN
    expect(screen.getByRole('tab', { name: 'Brassage' })).toBeInTheDocument()
    expect(screen.queryByText(/Aucun détail|Aucun detail/)).not.toBeInTheDocument()
  })

  it('shows numbered knockout rounds with scores visible in each card', () => {
    const root: Phase = { id: 'finals', name: 'Phase finale', order: 2 }
    const main: Phase = { id: 'main', name: 'Principale', order: 1, parentId: root.id, type: 'BRACKET' }
    const consolation: Phase = { id: 'consolation', name: 'Consolante', order: 2, parentId: root.id, type: 'BRACKET' }
    const quarters: Phase = { id: 'quarters', name: 'Quarts', order: 1, parentId: main.id }
    const semis: Phase = { id: 'semis', name: 'Demies', order: 2, parentId: main.id }
    const final: Phase = { id: 'final', name: 'Finale', order: 3, parentId: main.id }
    usePhasesMock.mockReturnValue({
      errorMessage: null,
      isLoading: false,
      phases: [root, final, consolation, main, semis, quarters],
    })

    const makeGames = (phase: Phase, count: number): Game[] => Array.from({ length: count }, (_, index) => ({
      id: `${phase.id}-${index}`,
      phase,
      court: 'Terrain 1',
      status: GameStatus.Completed,
      contestants: [
        { team: { id: 'team-2', name: 'Tigres' } },
        { team: { id: 'team-3', name: 'Lions' } },
      ],
      score: { pointsByTeam: { 'team-2': 21, 'team-3': 18 } },
    }))
    vi.mocked(useGames).mockReturnValue({
      errorMessage: null,
      isLoading: false,
      games: [...makeGames(final, 1), ...makeGames(semis, 2), ...makeGames(quarters, 4)],
    })

    renderView()

    const bracket = within(screen.getByRole('region', { name: 'Principale' }))
    const rounds = bracket.getAllByRole('heading', { level: 3 })
    expect(rounds.map((heading) => heading.textContent)).toEqual(['Quarts', 'Demies', 'Finale'])
    const columns = bracket.getAllByRole('group')
    expect(columns.map((column) => within(column).getAllByRole('article').length)).toEqual([4, 2, 1])
    expect(screen.queryByRole('region', { name: 'Consolante' })).not.toBeInTheDocument()
    expect(bracket.getByText('7 / 7 matchs joués')).toBeInTheDocument()
    expect(bracket.queryByRole('button')).not.toBeInTheDocument()

    const finalCard = within(within(columns[2]).getByRole('article'))
    expect(finalCard.getByText('21')).toBeInTheDocument()
    expect(finalCard.getByText('18')).toBeInTheDocument()
    expect(finalCard.getByRole('img', { name: 'Vainqueur' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('switch', { name: 'Tous les résultats' }))
    expect(screen.getByRole('region', { name: 'Consolante' })).toBeInTheDocument()
    expect(listPhasesStatisticsMock).not.toHaveBeenCalled()
  })

  it('shows an empty knockout state for a bracket without matches', () => {
    usePhasesMock.mockReturnValue({
      errorMessage: null,
      isLoading: false,
      phases: [{ id: 'phase-2', name: 'Bracket final', order: 2, type: 'BRACKET' }],
    })

    renderView()

    expect(screen.getByText('Aucun match à élimination directe n’est disponible pour cette équipe.')).toBeInTheDocument()
    expect(screen.queryByText("Aucune poule n'est disponible pour cette phase.")).not.toBeInTheDocument()
  })
})

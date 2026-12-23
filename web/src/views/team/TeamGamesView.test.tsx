import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ThemeProvider, createTheme } from '@mui/material'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TeamGamesView } from './TeamGamesView'
import { GameStatus, type Game } from '../../generated/api-client'
import * as useGamesModule from '../../hooks/useGames'

vi.mock('../../hooks/useGames', () => ({
  useGames: vi.fn(),
}))

const useGamesMock = vi.mocked(useGamesModule.useGames)

const renderTeamGames = () => render(
  <ThemeProvider theme={createTheme()}>
    <MemoryRouter>
      <TeamGamesView currentTeam={{ id: 'team-2', name: 'Tigres' }} />
    </MemoryRouter>
  </ThemeProvider>,
)

describe('TeamGamesView', () => {
  afterEach(() => {
    cleanup()
    localStorage.clear()
  })

  it('should render every game from the phases in which the team participates', () => {
    // GIVEN
    useGamesMock.mockReturnValue({
      errorMessage: null,
      games: [
        {
          id: 'game-1',
          position: 2,
          phase: { id: 'phase-1', name: 'Brassage', order: 1, type: 'POOL' },
          court: 'Terrain 1',
          status: GameStatus.Scheduled,
          time: new Date('2099-01-01T10:00:00Z'),
          contestants: [{ team: { id: 'team-2', name: 'Tigres' } }],
        },
        {
          id: 'game-2',
          position: 2,
          phase: { id: 'phase-1', name: 'Brassage', order: 1, type: 'POOL' },
          court: 'Terrain 1',
          status: GameStatus.Completed,
          contestants: [{ team: { id: 'team-2', name: 'Tigres' } }],
        },
        {
          id: 'game-before',
          position: 1,
          phase: { id: 'phase-1', name: 'Brassage', order: 1, type: 'POOL' },
          court: 'Terrain 1',
          status: GameStatus.Scheduled,
          contestants: [{ team: { id: 'team-3', name: 'Panthères' } }],
        },
        {
          id: 'game-other-phase',
          position: 3,
          phase: { id: 'phase-1', name: 'Brassage', order: 1, type: 'POOL' },
          court: 'Terrain 2',
          status: GameStatus.Scheduled,
          contestants: [{ team: { id: 'team-4', name: 'Lynx' } }],
        },
        {
          id: 'game-refereed-by-team',
          position: 3,
          phase: { id: 'phase-1', name: 'Brassage', order: 1, type: 'POOL' },
          court: 'Terrain 2',
          status: GameStatus.Scheduled,
          contestants: [{ team: { id: 'team-6', name: 'Lions' } }],
          referee: { id: 'team-2', name: 'Tigres' },
        },
        {
          id: 'game-same-name-other-phase',
          position: 4,
          phase: { id: 'phase-2', name: 'Finale', order: 2, type: 'POOL' },
          court: 'Terrain 2',
          status: GameStatus.Scheduled,
          contestants: [{ team: { id: 'team-5', name: 'Ours' } }],
        },
        {
          id: 'game-refereed-in-other-phase',
          position: 1,
          phase: { id: 'phase-2', name: 'Finale', order: 2, type: 'POOL' },
          court: 'Terrain 3',
          status: GameStatus.Scheduled,
          contestants: [{ team: { id: 'team-8', name: 'Pumas' } }],
          referee: { id: 'team-2', name: 'Tigres' },
        },
      ] as Game[],
      isLoading: false,
    })

    // WHEN
    renderTeamGames()

    // THEN
    expect(screen.getByRole('heading', { name: 'Matchs' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent))
      .toEqual(['En cours', 'À venir', 'Terminés'])
    expect(screen.getByText('Panthères')).toBeInTheDocument()
    expect(screen.getByText('Lynx')).toBeInTheDocument()
    expect(screen.getByText('Pumas')).toBeInTheDocument()
    expect(screen.queryByText('Ours')).not.toBeInTheDocument()
    expect(screen.getByText('1 match d’attente')).toBeInTheDocument()
  })

  it('should filter to games played or refereed by the team and restore both switch states', () => {
    useGamesMock.mockReturnValue({
      errorMessage: null,
      games: [
        {
          id: 'team-game',
          phase: { id: 'phase-1', name: 'Brassage', order: 1, type: 'POOL' },
          status: GameStatus.Scheduled,
          contestants: [
            { team: { id: 'team-2', name: 'Tigres' } },
            { team: { id: 'team-3', name: 'Panthères' } },
          ],
        },
        {
          id: 'phase-game',
          phase: { id: 'phase-1', name: 'Brassage', order: 1, type: 'POOL' },
          status: GameStatus.Scheduled,
          contestants: [{ team: { id: 'team-4', name: 'Lynx' } }, { team: { id: 'team-5', name: 'Ours' } }],
        },
        {
          id: 'referee-game',
          phase: { id: 'phase-2', name: 'Finale', order: 2, type: 'BRACKET' },
          status: GameStatus.Scheduled,
          time: new Date('2099-01-01T10:00:00Z'),
          contestants: [
            { team: { id: 'team-6', name: 'Lions' } },
            { team: { id: 'team-7', name: 'Aigles' } },
          ],
          referee: { id: 'team-2', name: 'Tigres' },
        },
      ] as Game[],
      isLoading: false,
    })

    const firstView = renderTeamGames()

    expect(screen.getByText('Lynx')).toBeInTheDocument()
    expect(screen.getByText('Lions')).toBeInTheDocument()

    const filter = screen.getByRole('switch', { name: 'Mes matchs' })
    expect(filter).not.toBeChecked()
    fireEvent.click(filter)

    expect(screen.queryByText('Lynx')).not.toBeInTheDocument()
    expect(screen.getByText('Panthères')).toBeInTheDocument()
    expect(screen.getByText('Lions')).toBeInTheDocument()
    expect(filter).toBeChecked()

    firstView.unmount()
    const restoredView = renderTeamGames()
    const restoredFilter = screen.getByRole('switch', { name: 'Mes matchs' })
    expect(restoredFilter).toBeChecked()
    expect(screen.queryByText('Lynx')).not.toBeInTheDocument()

    fireEvent.click(restoredFilter)
    restoredView.unmount()
    renderTeamGames()
    expect(screen.getByRole('switch', { name: 'Mes matchs' })).not.toBeChecked()
    expect(screen.getByText('Lynx')).toBeInTheDocument()
  })
})

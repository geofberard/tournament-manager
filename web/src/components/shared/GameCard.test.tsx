import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { ThemeProvider, createTheme } from '@mui/material'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GameCard } from './GameCard'
import { GameStatus } from '../../generated/api-client'
import { TEAM_REFEREE_GAME_PATH } from '../../app/routes'
import type { Game } from '../../services/gamesService'
import type { DisplayedGameStatus } from '../../services/gameStatus'

const navigateMock = vi.fn()

vi.mock('react-router-dom', () => ({
  useNavigate: () => navigateMock,
}))

const renderCard = (
  game: Game,
  displayedStatus: DisplayedGameStatus = game.status,
  waitingGamesCount?: number,
) =>
  render(
    <ThemeProvider theme={createTheme()}>
      <GameCard
        game={game}
        currentTeam={{ id: 'team-1', name: 'Aigles' }}
        displayedStatus={displayedStatus}
        waitingGamesCount={waitingGamesCount}
      />
    </ThemeProvider>,
  )

const baseGame: Game = {
  id: 'game-1',
  phase: { id: 'phase-1', name: 'Brassage', order: 1, type: 'POOL' },
  time: new Date('2026-05-01T18:30:00Z'),
  court: 'Central',
  status: GameStatus.Completed,
  contestants: [
    { team: { id: 'team-1', name: 'Aigles' } },
    { team: { id: 'team-2', name: 'Tigres' } },
  ],
  referee: { id: 'team-3', name: 'Pantheres' },
  score: {
    pointsByTeam: {
      'team-1': 21,
      'team-2': 18,
    },
  },
}

describe('GameCard', () => {
  afterEach(() => {
    cleanup()
    navigateMock.mockClear()
  })

  it('should align each final score with its team and retain the court', () => {
    // WHEN
    renderCard(baseGame)

    // THEN
    const [firstTeam, secondTeam] = screen.getAllByRole('listitem')
    expect(within(firstTeam).getByText('Aigles')).toBeInTheDocument()
    expect(within(firstTeam).getByText('21')).toBeInTheDocument()
    expect(within(secondTeam).getByText('Tigres')).toBeInTheDocument()
    expect(within(secondTeam).getByText('18')).toBeInTheDocument()
    expect(screen.getByText('Brassage')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Phases parentes' })).not.toBeInTheDocument()
    expect(screen.getByText('Central')).toBeInTheDocument()
    expect(screen.queryByText(/Arbitre/)).not.toBeInTheDocument()
  })

  it('should label a pending contestant in its slot and hide the score action', () => {
    // GIVEN
    const team = { id: 'team-1', name: 'Aigles' }

    // WHEN
    renderCard({
      ...baseGame,
      status: GameStatus.Scheduled,
      contestants: [{ rule: { outcome: 'LOSER', sourceGameId: 'semifinal' } }, { team }],
      referee: undefined,
      score: { pointsByTeam: {} },
    }, 'in_progress')

    // THEN
    const [first, second] = screen.getAllByRole('listitem')
    expect(within(first).getByText('Perdant du match semifinal')).toBeInTheDocument()
    expect(within(second).getByText('Aigles')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Saisir le score' })).not.toBeInTheDocument()
  })

  it('should show all parent phases in order and the match phase separately', () => {
    const root = { id: 'phase-finale', name: 'Phase finale', order: 1 }
    const bracket = { id: 'consolante', name: 'Consolante', order: 1 }
    const phase = { id: 'demi-finale', name: 'Demi-finale', order: 1 }

    renderCard({ ...baseGame, phase, phasePath: [root, bracket, phase] })

    const parents = screen.getByRole('list', { name: 'Phases parentes' })
    expect(within(parents).getAllByRole('listitem').map((item) => item.textContent))
      .toEqual(['Phase finale', '›Consolante'])
    expect(within(parents).queryByText('Demi-finale')).not.toBeInTheDocument()
    expect(screen.getByText('Demi-finale')).toBeInTheDocument()
  })

  it('should render the court without a fallback time when no time is planned', () => {
    // WHEN
    renderCard({
      ...baseGame,
      time: undefined,
      status: GameStatus.Scheduled,
    })

    // THEN
    expect(screen.queryByText(/Horaire a definir/)).not.toBeInTheDocument()
    expect(screen.getByText('Central')).toBeInTheDocument()
  })

  it('should render the number of games remaining before an upcoming game', () => {
    renderCard({
      ...baseGame,
      status: GameStatus.Scheduled,
    }, 'scheduled', 2)

    expect(screen.getByText('2 matchs d’attente')).toBeInTheDocument()
    expect(screen.getByText('Arb. Pantheres')).toBeInTheDocument()
  })

  it('should omit the referee block when no referee is provided', () => {
    // WHEN
    const { container } = renderCard({
      ...baseGame,
      referee: undefined,
    })

    // THEN
    expect(container).not.toHaveTextContent('Arbitre :')
  })

  it('should render missing scores as dashes', () => {
    // WHEN
    renderCard({
      ...baseGame,
      score: {
        pointsByTeam: {
          'team-1': 21,
        },
      },
    })

    // THEN
    expect(within(screen.getAllByRole('listitem')[1]).getByText('–')).toBeInTheDocument()
    expect(screen.queryByRole('img', { name: 'Vainqueur' })).not.toBeInTheDocument()
  })

  it('should highlight the winner of a completed game', () => {
    // WHEN
    renderCard(baseGame)

    // THEN
    expect(within(screen.getAllByRole('listitem')[0]).getByRole('img', { name: 'Vainqueur' })).toBeInTheDocument()
  })

  it('should render the planned time', () => {
    // WHEN
    renderCard({ ...baseGame, time: new Date(2026, 4, 1, 18, 30), status: GameStatus.Scheduled })

    // THEN
    expect(screen.getByText('18:30')).toBeInTheDocument()
  })

  it('should open arbitration when the referee label in the action row is clicked', () => {
    renderCard({
      ...baseGame,
      id: 'game-2',
      status: GameStatus.Scheduled,
      time: new Date('2020-05-01T18:30:00Z'),
      referee: { id: 'team-1', name: 'Aigles' },
    }, 'in_progress')

    const button = screen.getByRole('button', { name: 'Ouvrir l’arbitrage', description: 'Arb. Aigles' })
    fireEvent.click(within(button).getByText('Arb. Aigles'))

    expect(navigateMock).toHaveBeenCalledWith(
      TEAM_REFEREE_GAME_PATH.replace(':id', 'game-2'),
    )
  })

  it('should not render an arbitration action for a team that is not the referee', () => {
    renderCard({
      ...baseGame,
      status: GameStatus.Scheduled,
      time: new Date('2020-05-01T18:30:00Z'),
    }, 'in_progress')

    expect(screen.getByText('Arb. Pantheres')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('should describe the referee without addressing a team that does not play the game', () => {
    renderCard({
      ...baseGame,
      status: GameStatus.Scheduled,
      time: new Date('2020-05-01T18:30:00Z'),
      contestants: [
        { team: { id: 'team-2', name: 'Tigres' } },
        { team: { id: 'team-4', name: 'Lynx' } },
      ],
    }, 'in_progress')

    expect(screen.getByText('Arb. Pantheres')).toBeInTheDocument()
  })

  it('should render a score action when teams must referee themselves', () => {
    renderCard({
      ...baseGame,
      id: 'game-3',
      referee: undefined,
      status: GameStatus.Scheduled,
      time: new Date('2020-05-01T18:30:00Z'),
    }, 'in_progress')

    expect(screen.queryByText('21')).not.toBeInTheDocument()
    expect(screen.queryByText('18')).not.toBeInTheDocument()
    const button = screen.getByRole('button', { name: 'Saisir le score', description: 'Auto-arbitrage' })

    fireEvent.click(button)

    expect(navigateMock).toHaveBeenCalledWith(
      TEAM_REFEREE_GAME_PATH.replace(':id', 'game-3'),
    )
  })

  it('should explain auto-arbitration without allowing score entry before the game starts', () => {
    renderCard({
      ...baseGame,
      referee: undefined,
      status: GameStatus.Scheduled,
      time: new Date('2099-05-01T18:30:00Z'),
    }, 'scheduled', 1)

    expect(screen.getByText('1 match d’attente')).toBeInTheDocument()
    expect(screen.getByText('Auto-arbitrage')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Saisir le score' })).not.toBeInTheDocument()
  })

  it('should not allow an unrelated team to enter an auto-refereed game score', () => {
    renderCard({
      ...baseGame,
      referee: undefined,
      status: GameStatus.Scheduled,
      time: new Date('2020-05-01T18:30:00Z'),
      contestants: [
        { team: { id: 'team-2', name: 'Tigres' } },
        { team: { id: 'team-4', name: 'Lynx' } },
      ],
    }, 'in_progress')

    expect(screen.queryByRole('button', { name: 'Saisir le score' })).not.toBeInTheDocument()
  })

  it('should not render an arbitration button for scheduled games', () => {
    renderCard({
      ...baseGame,
      status: GameStatus.Scheduled,
    })

    expect(
      screen.queryByRole('button', { name: 'Ouvrir l’arbitrage' }),
    ).not.toBeInTheDocument()
  })

  it('should not render an arbitration button when the game is completed', () => {
    renderCard({
      ...baseGame,
      status: GameStatus.Completed,
    })

    expect(
      screen.queryByRole('button', { name: 'Ouvrir l’arbitrage' }),
    ).not.toBeInTheDocument()
  })
})

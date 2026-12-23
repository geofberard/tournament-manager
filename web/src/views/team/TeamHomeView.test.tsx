import { act, cleanup, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  TEAM_BUVETTE_PATH,
  TEAM_GAMES_PATH,
  TEAM_REFEREE_GAME_PATH,
  TEAM_RESULTS_PATH,
  TEAM_TERRAINS_PATH,
} from '../../app/routes'
import { GameStatus } from '../../generated/api-client'
import { useGames } from '../../hooks/useGames'
import type { Game } from '../../services/gamesService'
import { TeamHomeView } from './TeamHomeView'

vi.mock('../../hooks/useGames', () => ({ useGames: vi.fn() }))

const currentTeam = { id: 'tigres', name: 'Les Tigres' }
const aigles = { id: 'aigles', name: 'Les Aigles' }
const lynx = { id: 'lynx', name: 'Les Lynx' }
const game: Game = {
  id: 'arbitrage',
  phase: { id: 'poule-b', name: 'Poule B', order: 1 },
  status: GameStatus.Scheduled,
  position: 1,
  court: 'Terrain 2',
  time: new Date(2099, 0, 1, 14, 20),
  contestants: [{ team: aigles }, { team: lynx }],
  referee: currentTeam,
  score: { pointsByTeam: {} },
}

const renderView = (result: Partial<ReturnType<typeof useGames>> = {}) => {
  vi.mocked(useGames).mockReturnValue({ games: [], errorMessage: null, isLoading: false, ...result })
  return render(
    <MemoryRouter>
      <TeamHomeView currentTeam={currentTeam} />
    </MemoryRouter>,
  )
}

describe('TeamHomeView', () => {
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('should keep the four team destinations available without a scheduled game', () => {
    renderView({ games: [{ ...game, status: GameStatus.Completed }] })

    expect(screen.getByRole('heading', { name: 'À vous de jouer.' })).toBeInTheDocument()
    expect(screen.getByText('Les Tigres')).toBeInTheDocument()
    expect(screen.getByText('Aucun match à jouer ou à arbitrer pour le moment.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Voir mes matchs' })).toHaveAttribute('href', TEAM_GAMES_PATH)
    expect(screen.getByRole('link', { name: 'Voir la carte de la buvette' })).toHaveAttribute('href', TEAM_BUVETTE_PATH)
    expect(screen.getByRole('link', { name: 'Plan des terrains' })).toHaveAttribute('href', TEAM_TERRAINS_PATH)
    expect(screen.getByRole('link', { name: 'Résultats et classement' })).toHaveAttribute('href', TEAM_RESULTS_PATH)
  })

  it('should announce the assigned refereeing role before listing the participating teams', () => {
    renderView({ games: [game] })

    const appointment = within(screen.getByRole('region', { name: 'Vous arbitrez' }))
    expect(appointment.getByText('À venir')).toBeInTheDocument()
    expect(appointment.getByText('14 h 20 · Terrain 2')).toBeInTheDocument()
    expect(appointment.getByText('Les Aigles – Les Lynx')).toBeInTheDocument()
    expect(appointment.queryByText('Les Tigres', { exact: false })).not.toBeInTheDocument()
    expect(appointment.getByRole('link', { name: 'Voir mes matchs' })).toHaveAttribute('href', TEAM_GAMES_PATH)
    expect(appointment.queryByRole('link', { name: 'Ouvrir l’arbitrage' })).not.toBeInTheDocument()
  })

  it('should present the next match the team plays and ignore unrelated games', () => {
    renderView({ games: [
      { ...game, id: 'unrelated', time: undefined, court: 'Terrain 1', referee: aigles },
      { ...game, id: 'playing', court: 'Terrain 3', referee: aigles, contestants: [{ team: currentTeam }, { team: lynx }] },
    ] })

    const appointment = within(screen.getByRole('region', { name: 'Vous jouez' }))
    expect(appointment.getByText('Les Tigres – Les Lynx')).toBeInTheDocument()
    expect(appointment.getByText('14 h 20 · Terrain 3')).toBeInTheDocument()
  })

  it('should prioritize an active refereeing assignment when its start time passes', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2099, 0, 1, 14, 19, 55))
    renderView({ games: [
      { ...game, id: 'playing', court: 'Terrain 1', time: undefined, referee: aigles, contestants: [{ team: currentTeam }, { team: lynx }] },
      game,
    ] })

    expect(screen.getByRole('heading', { name: 'Vous jouez' })).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(10_000))

    const appointment = within(screen.getByRole('region', { name: 'Vous arbitrez' }))
    expect(appointment.getByText('En cours')).toBeInTheDocument()
    expect(appointment.getByRole('link', { name: 'Ouvrir l’arbitrage' })).toHaveAttribute(
      'href',
      TEAM_REFEREE_GAME_PATH.replace(':id', 'arbitrage'),
    )
  })

  it.each([
    { isLoading: true, errorMessage: null, message: 'Chargement du planning…' },
    { isLoading: false, errorMessage: 'Erreur réseau', message: 'Le planning est indisponible pour le moment.' },
  ])('should keep the practical links accessible when the schedule is unavailable', ({ message, ...result }) => {
    renderView({ ...result, games: [game] })

    expect(screen.getByText(message)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Voir mes matchs' })).toHaveAttribute('href', TEAM_GAMES_PATH)
    expect(screen.getByRole('link', { name: 'Voir la carte de la buvette' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Plan des terrains' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Vous arbitrez' })).not.toBeInTheDocument()
  })
})

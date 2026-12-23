import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { ThemeProvider, createTheme } from '@mui/material'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AlertProvider } from '../app/AlertProvider'
import { Router } from './Router'
import { teamPhotosApi, type Game } from '../services/apiClient'
import { GameStatus } from '../generated/api-client'
import {
  ADMIN_GAMES_PATH,
  ADMIN_HOME_PATH,
  ADMIN_LOGIN_PATH,
  ADMIN_PHASES_PATH,
  ADMIN_PHOTOS_PATH,
  ADMIN_TEAMS_PATH,
  ADMIN_COURTS_PATH,
  ADMIN_REFEREE_GAME_PATH,
  ADMIN_RESULTS_PATH,
  PUBLIC_HOME_PATH,
  TEAM_REFEREE_GAME_PATH,
  TEAM_GAMES_PATH,
  TEAM_HOME_PATH,
  TEAM_LOGIN_PATH,
} from './routes'
import * as useGamesModule from '../hooks/useGames'
import * as useGameModule from '../hooks/useGame'
import * as useTeamLoginModule from '../hooks/useTeamLogin'
import * as useAdminSessionModule from '../hooks/useAdminSession'
import * as usePhasesModule from '../hooks/usePhases'
import * as useTeamsModule from '../hooks/useTeams'
import * as statisticsService from '../services/statisticsService'
import * as gamesService from '../services/gamesService'

vi.mock('../hooks/useTeamLogin', () => ({
  useTeamLogin: vi.fn(),
}))

vi.mock('../hooks/useAdminSession', () => ({
  useAdminSession: vi.fn(),
}))

vi.mock('../hooks/useTeams', () => ({
  useTeams: vi.fn(),
}))

vi.mock('../hooks/useGames', () => ({
  useGames: vi.fn(),
}))

vi.mock('../hooks/useGame', () => ({
  useGame: vi.fn(),
}))

vi.mock('../hooks/usePhases', () => ({
  usePhases: vi.fn(),
}))

vi.mock('../services/statisticsService', () => ({
  getPhaseStatistics: vi.fn(),
}))

const useTeamLoginMock = vi.mocked(useTeamLoginModule.useTeamLogin)
const useAdminSessionMock = vi.mocked(useAdminSessionModule.useAdminSession)
const useTeamsMock = vi.mocked(useTeamsModule.useTeams)
const useGamesMock = vi.mocked(useGamesModule.useGames)
const useGameMock = vi.mocked(useGameModule.useGame)
const usePhasesMock = vi.mocked(usePhasesModule.usePhases)
const getPhaseStatisticsMock = vi.mocked(statisticsService.getPhaseStatistics)

const renderRouter = () =>
  render(
    <ThemeProvider theme={createTheme()}>
      <AlertProvider>
        <Router />
      </AlertProvider>
    </ThemeProvider>,
  )

const setPath = (path: string) => {
  window.history.replaceState({}, '', path)
}

describe('Router', () => {
  beforeEach(() => {
    useTeamsMock.mockReturnValue({
      errorMessage: null,
      isLoading: false,
      teams: [],
    })
    useGamesMock.mockReturnValue({
      errorMessage: null,
      games: [],
      isLoading: false,
    })
    useGameMock.mockReturnValue({
      game: null,
      isLoading: false,
      errorMessage: null,
    })
    getPhaseStatisticsMock.mockResolvedValue({
      completionRate: 0,
      gameCount: 0,
      teams: [],
      teamStats: [],
    })
    usePhasesMock.mockReturnValue({
      errorMessage: null,
      isLoading: false,
      phases: [],
    })
  })

  afterEach(() => {
    cleanup()
    window.history.replaceState({}, '', '/')
  })

  it('should render the public page for /public', () => {
    // GIVEN
    setPath(PUBLIC_HOME_PATH)

    useTeamLoginMock.mockReturnValue({
      clearTeamSelection: vi.fn(),
      currentTeam: null,
      handleTeamChange: vi.fn(),
    })
    useAdminSessionMock.mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
      login: vi.fn(),
      logout: vi.fn(),
      username: null,
    })

    // WHEN
    renderRouter()

    // THEN
    expect(screen.getByText("Aucun tournoi n'est configuré pour le moment.")).toBeInTheDocument()
  })

  it('should redirect /team to /team/login when no team is selected', async () => {
    // GIVEN
    setPath(TEAM_HOME_PATH)

    useTeamLoginMock.mockReturnValue({
      clearTeamSelection: vi.fn(),
      currentTeam: null,
      handleTeamChange: vi.fn(),
    })
    useAdminSessionMock.mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
      login: vi.fn(),
      logout: vi.fn(),
      username: null,
    })
    useTeamsMock.mockReturnValue({
      errorMessage: null,
      isLoading: true,
      teams: [],
    })

    // WHEN
    renderRouter()

    // THEN
    expect(screen.getByText('Tournois')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toBeInTheDocument()

    await waitFor(() => {
      expect(window.location.pathname).toBe(TEAM_LOGIN_PATH)
    })
  })

  it('should render the team home page when a team is selected', async () => {
    // GIVEN
    setPath(TEAM_LOGIN_PATH)

    useTeamLoginMock.mockReturnValue({
      clearTeamSelection: vi.fn(),
      currentTeam: { id: 'team-2', name: 'Tigres' },
      handleTeamChange: vi.fn(),
    })
    useAdminSessionMock.mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
      login: vi.fn(),
      logout: vi.fn(),
      username: null,
    })

    // WHEN
    renderRouter()

    // THEN
    expect(screen.getByText('Espace équipe')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'À vous de jouer.' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Résultats et classement' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Voir mes matchs' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Voir la carte de la buvette' })).toBeInTheDocument()
    const instagramLink = screen.getByRole('link', { name: /Suivre le SCUF Volley sur Instagram/ })
    expect(instagramLink).toHaveAttribute('href', 'https://www.instagram.com/scuf_volleyball/')
    expect(instagramLink).toHaveAttribute('target', '_blank')

    await waitFor(() => {
      expect(window.location.pathname).toBe(TEAM_HOME_PATH)
    })
  })

  it('should open the photo dialog from the matches header and return home from the SCUF logo', () => {
    // GIVEN
    setPath(TEAM_GAMES_PATH)

    useTeamLoginMock.mockReturnValue({
      clearTeamSelection: vi.fn(),
      currentTeam: { id: 'team-2', name: 'Tigres' },
      handleTeamChange: vi.fn(),
    })
    useAdminSessionMock.mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
      login: vi.fn(),
      logout: vi.fn(),
      username: null,
    })

    useGamesMock.mockReturnValue({
      errorMessage: null,
      games: [
        {
          id: 'game-1',
          position: 1,
          phase: { id: 'phase-1', name: 'Brassage', order: 1, type: 'POOL' },
          court: 'Court 1',
          time: new Date('2099-01-01T10:00:00Z'),
          status: GameStatus.Scheduled,
          contestants: [{ team: { id: 'team-2', name: 'Tigres' } }],
        },
        {
          id: 'game-2',
          position: 2,
          phase: { id: 'phase-1', name: 'Brassage', order: 1, type: 'POOL' },
          court: 'Court 1',
          status: GameStatus.Completed,
          contestants: [{ team: { id: 'team-2', name: 'Tigres' } }],
        },
      ] as Game[],
      isLoading: false,
    })

    // WHEN
    renderRouter()

    // THEN
    expect(screen.getByRole('heading', { name: 'Matchs' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'À venir' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Terminés' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Résultats' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Photos d’équipe' }))
    const photos = screen.getByRole('dialog', { name: 'Photos d’équipe' })
    expect(within(photos).getByRole('button', { name: 'Appareil photo' })).toBeInTheDocument()
    expect(window.location.pathname).toBe(TEAM_GAMES_PATH)
    fireEvent.click(within(photos).getByRole('button', { name: 'Fermer' }))

    fireEvent.click(screen.getByRole('link', { name: 'SCUF – Accueil de l’espace équipe' }))
    expect(window.location.pathname).toBe(TEAM_HOME_PATH)
    expect(screen.getByRole('heading', { name: 'À vous de jouer.' })).toBeInTheDocument()
  })

  it('should redirect /admin to /admin/login when the admin is not authenticated', async () => {
    // GIVEN
    setPath(ADMIN_HOME_PATH)

    useTeamLoginMock.mockReturnValue({
      clearTeamSelection: vi.fn(),
      currentTeam: null,
      handleTeamChange: vi.fn(),
    })
    useAdminSessionMock.mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
      login: vi.fn(),
      logout: vi.fn(),
      username: null,
    })

    // WHEN
    renderRouter()

    // THEN
    expect(screen.getByText('Connexion admin')).toBeInTheDocument()

    await waitFor(() => {
      expect(window.location.pathname).toBe(ADMIN_LOGIN_PATH)
    })
  })

  it('should render the admin area when the admin is authenticated', async () => {
    // GIVEN
    setPath(ADMIN_LOGIN_PATH)

    useTeamLoginMock.mockReturnValue({
      clearTeamSelection: vi.fn(),
      currentTeam: null,
      handleTeamChange: vi.fn(),
    })
    useAdminSessionMock.mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      logout: vi.fn(),
      username: 'admin',
    })

    // WHEN
    renderRouter()

    // THEN
    expect(screen.getByRole('heading', { name: 'Matchs' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Se déconnecter' })).toBeInTheDocument()

    await waitFor(() => {
      expect(window.location.pathname).toBe(ADMIN_GAMES_PATH)
    })
  })

  it('should open the admin photos page from the menu', async () => {
    setPath(ADMIN_TEAMS_PATH)
    useTeamLoginMock.mockReturnValue({
      clearTeamSelection: vi.fn(),
      currentTeam: null,
      handleTeamChange: vi.fn(),
    })
    useAdminSessionMock.mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      logout: vi.fn(),
      username: 'admin',
    })
    const listPhotos = vi.spyOn(teamPhotosApi, 'listTeamPhotos').mockResolvedValue([])

    try {
      renderRouter()
      fireEvent.click(screen.getByRole('button', { name: 'Photos' }))

      expect(window.location.pathname).toBe(ADMIN_PHOTOS_PATH)
      expect(screen.getByRole('heading', { name: 'Photos des équipes' })).toBeInTheDocument()
      expect(await screen.findByText('Aucune photo envoyée pour le moment.')).toBeVisible()
      expect(listPhotos).toHaveBeenCalledOnce()
    } finally {
      listPhotos.mockRestore()
    }
  })

  it('should render the admin phases page when requested', () => {
    // GIVEN
    setPath(ADMIN_PHASES_PATH)

    useTeamLoginMock.mockReturnValue({
      clearTeamSelection: vi.fn(),
      currentTeam: null,
      handleTeamChange: vi.fn(),
    })
    useAdminSessionMock.mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      logout: vi.fn(),
      username: 'admin',
    })
    usePhasesMock.mockReturnValue({
      errorMessage: null,
      isLoading: false,
      phases: [{ details: 'Premiere phase', id: 'phase-1', name: 'Brassage', order: 1, type: 'POOL' }],
    })

    // WHEN
    renderRouter()

    // THEN
    expect(screen.getByRole('heading', { name: 'Phases' })).toBeInTheDocument()
    expect(screen.getByText('Brassage')).toBeInTheDocument()
  })

  it('should render the admin games page when requested', () => {
    // GIVEN
    setPath(ADMIN_GAMES_PATH)

    useTeamLoginMock.mockReturnValue({
      clearTeamSelection: vi.fn(),
      currentTeam: null,
      handleTeamChange: vi.fn(),
    })
    useAdminSessionMock.mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      logout: vi.fn(),
      username: 'admin',
    })
    useGamesMock.mockReturnValue({
      errorMessage: null,
      games: [
        {
          contestants: [
            { team: { id: 'team-1', name: 'Tigres' } },
            { team: { id: 'team-2', name: 'Lynx' } },
          ],
          court: 'Terrain 1',
          id: 'game-1',
          phase: { id: 'phase-1', name: 'Brassage', order: 1, type: 'POOL' },
          referee: { id: 'team-3', name: 'Aigles' },
          score: { pointsByTeam: { 'team-1': 21, 'team-2': 18 } },
          status: 'completed',
          time: new Date('2026-05-03T10:30:00.000Z'),
        },
      ],
      isLoading: false,
    })

    // WHEN
    renderRouter()

    // THEN
    expect(screen.getByRole('heading', { name: 'Matchs' })).toBeInTheDocument()
    expect(screen.getByText('Brassage')).toBeInTheDocument()
  })

  it('should render the admin teams page when requested', () => {
    // GIVEN
    setPath(ADMIN_TEAMS_PATH)

    useTeamLoginMock.mockReturnValue({
      clearTeamSelection: vi.fn(),
      currentTeam: null,
      handleTeamChange: vi.fn(),
    })
    useAdminSessionMock.mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      logout: vi.fn(),
      username: 'admin',
    })
    useTeamsMock.mockReturnValue({
      errorMessage: null,
      isLoading: false,
      teams: [{ id: 'team-1', name: 'Aigles' }],
    })

    // WHEN
    renderRouter()

    // THEN
    expect(screen.getByRole('heading', { name: 'Équipes' })).toBeInTheDocument()
    expect(screen.getByText('Aigles')).toBeInTheDocument()
  })

  it('should render the admin terrains page when requested', () => {
    setPath(ADMIN_COURTS_PATH)
    useTeamLoginMock.mockReturnValue({
      clearTeamSelection: vi.fn(),
      currentTeam: null,
      handleTeamChange: vi.fn(),
    })
    useAdminSessionMock.mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      logout: vi.fn(),
      username: 'admin',
    })

    renderRouter()

    expect(screen.getByRole('heading', { name: 'Terrains' })).toBeInTheDocument()
    expect(screen.getByText('Aucun match planifié sur les terrains.')).toBeInTheDocument()
  })

  it('should render the admin results page when requested', () => {
    setPath(ADMIN_RESULTS_PATH)
    useTeamLoginMock.mockReturnValue({
      clearTeamSelection: vi.fn(),
      currentTeam: null,
      handleTeamChange: vi.fn(),
    })
    useAdminSessionMock.mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      logout: vi.fn(),
      username: 'admin',
    })

    renderRouter()

    expect(screen.getByRole('heading', { name: 'Classements' })).toBeInTheDocument()
  })

  it('should allow logging out from the admin area', () => {
    // GIVEN
    const logout = vi.fn().mockResolvedValue(undefined)

    setPath(ADMIN_HOME_PATH)

    useTeamLoginMock.mockReturnValue({
      clearTeamSelection: vi.fn(),
      currentTeam: null,
      handleTeamChange: vi.fn(),
    })
    useAdminSessionMock.mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      logout,
      username: 'admin',
    })

    renderRouter()

    // WHEN
    fireEvent.click(screen.getByRole('button', { name: 'Se déconnecter' }))

    // THEN
    expect(logout).toHaveBeenCalledOnce()
  })

  it("should allow clearing the selected team from the team area", () => {
    // GIVEN
    const clearTeamSelection = vi.fn()

    setPath(TEAM_HOME_PATH)

    useTeamLoginMock.mockReturnValue({
      clearTeamSelection,
      currentTeam: { id: 'team-2', name: 'Tigres' },
      handleTeamChange: vi.fn(),
    })
    useAdminSessionMock.mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
      login: vi.fn(),
      logout: vi.fn(),
      username: null,
    })

    renderRouter()

    expect(screen.getByTestId('LogoutIcon')).toBeInTheDocument()

    // WHEN
    fireEvent.click(screen.getByRole('button', { name: "Changer d'équipe" }))

    // THEN
    expect(clearTeamSelection).toHaveBeenCalledOnce()
  })

  it('should render the referee game view when navigating to referee path', () => {
    const sampleGame: Game = {
      id: 'game-1',
      phase: { id: 'phase-1', name: 'Phase Finale', order: 1, type: 'POOL' },
      time: new Date(),
      court: 'Terrain 1',
      status: 'scheduled',
      contestants: [
        { team: { id: 'team-2', name: 'Tigres' } },
        { team: { id: 'team-3', name: 'Lions' } },
      ],
      score: { pointsByTeam: { 'team-2': 0, 'team-3': 0 } },
    }

    setPath(TEAM_REFEREE_GAME_PATH.replace(':id', 'game-1'))

    useTeamLoginMock.mockReturnValue({
      clearTeamSelection: vi.fn(),
      currentTeam: { id: 'team-2', name: 'Tigres' },
      handleTeamChange: vi.fn(),
    })
    useAdminSessionMock.mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
      login: vi.fn(),
      logout: vi.fn(),
      username: null,
    })

    useGameMock.mockReturnValue({
      game: sampleGame,
      isLoading: false,
      errorMessage: null,
    })

    renderRouter()

    expect(screen.getByRole('heading', { level: 1, name: 'Arbitrage' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Score de Tigres' })).toHaveValue('0')
    expect(screen.getByRole('textbox', { name: 'Score de Lions' })).toHaveValue('0')
    expect(screen.getByText(/Terrain 1/)).toBeInTheDocument()
    expect(screen.getByText(/Phase Finale/)).toBeInTheDocument()
  })

  it('lets an admin without a team reopen and score a completed final using the shared scoreboard', async () => {
    const final: Game = {
      id: 'admin-final',
      phase: { id: 'phase-final', name: 'Finale', order: 1, type: 'BRACKET' },
      court: 'Central',
      status: GameStatus.Completed,
      contestants: [{ team: { id: 'a', name: 'Tigres' } }, { team: { id: 'b', name: 'Lions' } }],
      referee: { id: 'c', name: 'Aigles' },
      score: { pointsByTeam: { a: 20, b: 19 } },
    }

    setPath(ADMIN_GAMES_PATH)
    useTeamLoginMock.mockReturnValue({
      clearTeamSelection: vi.fn(),
      currentTeam: null,
      handleTeamChange: vi.fn(),
    })
    useAdminSessionMock.mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      logout: vi.fn(),
      username: 'admin',
    })
    useGamesMock.mockReturnValue({
      errorMessage: null,
      isLoading: false,
      games: [final, { ...final, id: 'other-game', court: 'Annexe' }],
    })
    useGameMock.mockReturnValue({ errorMessage: null, isLoading: false, game: final })
    const saveScore = vi.spyOn(gamesService, 'upsertGameScore').mockResolvedValue({ pointsByTeam: { a: 22, b: 19 } })
    const gridKey = 'admin-games-grid-state-v1'
    const previousGridState = localStorage.getItem(gridKey)
    localStorage.setItem(gridKey, JSON.stringify({ filters: { courts: ['Central'] } }))

    try {
      renderRouter()
      expect(screen.getByText('1 match sur 2')).toBeInTheDocument()
      fireEvent.click(screen.getByRole('link', { name: 'Arbitrer le match Tigres – Lions' }))

      expect(window.location.pathname).toBe(ADMIN_REFEREE_GAME_PATH.replace(':id', final.id))
      expect(useGameMock).toHaveBeenCalledWith(final.id)
      const scoreInput = screen.getByRole('textbox', { name: 'Score de Tigres' })
      expect(scoreInput).toHaveValue('20')
      fireEvent.change(scoreInput, { target: { value: '21' } })
      fireEvent.click(screen.getByRole('button', { name: 'Plein écran' }))
      fireEvent.click(screen.getByRole('button', { name: /ajouter un point à tigres/i }))
      expect(screen.getByTestId('score-a')).toHaveTextContent('22')
      fireEvent.click(screen.getByRole('button', { name: /quitter le mode plein écran/i }))
      fireEvent.click(screen.getByRole('button', { name: 'Valider le score' }))

      expect(await screen.findByRole('columnheader', { name: 'Arbitrer' })).toBeInTheDocument()
      expect(window.location.pathname).toBe(ADMIN_GAMES_PATH)
      expect(screen.getByText('1 match sur 2')).toBeInTheDocument()
      expect(saveScore).toHaveBeenCalledWith(final.id, { a: 22, b: 19 })
    } finally {
      saveScore.mockRestore()
      if (previousGridState === null) localStorage.removeItem(gridKey)
      else localStorage.setItem(gridKey, previousGridState)
    }
  })

  it('requires an admin session to open the admin referee page directly', () => {
    setPath(ADMIN_REFEREE_GAME_PATH.replace(':id', 'game-1'))
    useTeamLoginMock.mockReturnValue({
      clearTeamSelection: vi.fn(),
      currentTeam: { id: 'team-2', name: 'Tigres' },
      handleTeamChange: vi.fn(),
    })
    useAdminSessionMock.mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
      login: vi.fn(),
      logout: vi.fn(),
      username: null,
    })

    renderRouter()

    expect(window.location.pathname).toBe(ADMIN_LOGIN_PATH)
    expect(screen.queryByRole('button', { name: 'Valider le score' })).not.toBeInTheDocument()
  })
})

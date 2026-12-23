import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ThemeProvider, createTheme } from '@mui/material'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, beforeEach, vi } from 'vitest'
import { AlertProvider } from '../../app/AlertProvider'
import { GameCounter } from './GameCounter'
import type { Game } from '../../services/apiClient'

const renderCounter = (game: Game) =>
  render(
    <ThemeProvider theme={createTheme()}>
      <MemoryRouter initialEntries={['/']}>
        <AlertProvider>
          <GameCounter game={game} matchDetails={null} renderHeader={(fullscreenAction) => fullscreenAction} returnPath="/team/games" />
        </AlertProvider>
      </MemoryRouter>
    </ThemeProvider>,
  )

const game: Game = {
  id: 'game-1',
  phase: { id: 'phase-1', name: 'Phase Finale', order: 1, type: 'POOL' },
  time: new Date('2026-05-01T18:30:00Z'),
  court: 'Central',
  status: 'scheduled',
  contestants: [
    { team: { id: 'team-1', name: 'Aigles' } },
    { team: { id: 'team-2', name: 'Tigres' } },
  ],
  referee: undefined,
  score: { pointsByTeam: { 'team-1': 2, 'team-2': 5 } },
}

describe('GameCounter', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  beforeEach(() => {
    globalThis.localStorage.clear()
  })

  it('should hide scoring controls when a team is pending', () => {
    renderCounter({
      ...game,
      contestants: [{ rule: { sourceGameId: 'semi', outcome: 'WINNER' } }, game.contestants[1]],
      score: { pointsByTeam: {} },
    })

    expect(screen.getByRole('alert')).toHaveTextContent('Vainqueur du match semi – Tigres')
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('should render contestants and initial scores', async () => {
    renderCounter(game)

    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Score de Aigles' })).toHaveValue('2'))
    expect(screen.getByText('Aigles')).toBeInTheDocument()
    expect(screen.getByText('Tigres')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Score de Tigres' })).toHaveValue('5')
  })

  it('should increment the team score when the plus button is clicked', async () => {
    renderCounter(game)

    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Score de Aigles' })).toHaveValue('2'))

    fireEvent.click(screen.getByRole('button', { name: /ajouter un point à aigles/i }))

    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Score de Aigles' })).toHaveValue('3'))
  })

  it('should render the fullscreen mode button', async () => {
    renderCounter(game)

    expect(screen.getByRole('button', { name: /^plein écran$/i })).toBeInTheDocument()
  })

  it('should switch to fullscreen scoreboard mode and return on close', async () => {
    renderCounter(game)

    expect(screen.queryByTestId('fullscreen-scoreboard')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^plein écran$/i }))

    expect(screen.getByTestId('fullscreen-scoreboard')).toBeInTheDocument()
    expect(screen.getByTestId('score-team-1')).toHaveTextContent('2')
    expect(screen.getByTestId('score-team-2')).toHaveTextContent('5')

    fireEvent.click(screen.getByRole('button', { name: /quitter le mode plein écran/i }))

    expect(screen.queryByTestId('fullscreen-scoreboard')).not.toBeInTheDocument()
  })

  it('should show a directly entered score in scorekeeper mode', () => {
    renderCounter(game)

    fireEvent.change(screen.getByRole('textbox', { name: 'Score de Aigles' }), { target: { value: '21' } })
    fireEvent.click(screen.getByRole('button', { name: /^plein écran$/i }))

    expect(screen.getByTestId('score-team-1')).toHaveTextContent('21')
  })

  it('should update the score when tapping a team block in fullscreen mode', async () => {
    renderCounter(game)

    fireEvent.click(screen.getByRole('button', { name: /^plein écran$/i }))
    fireEvent.click(screen.getByRole('button', { name: /ajouter un point à aigles/i }))

    await waitFor(() => expect(screen.getByTestId('score-team-1')).toHaveTextContent('3'))
    expect(screen.getByTestId('last-point-team-1')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /retirer un point à tigres/i }))

    await waitFor(() => expect(screen.getByTestId('score-team-2')).toHaveTextContent('4'))
  })

  it('should switch sides from the fullscreen scoreboard', async () => {
    renderCounter(game)

    fireEvent.click(screen.getByRole('button', { name: /^plein écran$/i }))

    const blockOrder = () =>
      screen.getAllByTestId(/^scoreboard-block-/).map((block) => block.dataset.testid)

    expect(blockOrder()).toEqual(['scoreboard-block-team-1', 'scoreboard-block-team-2'])

    fireEvent.click(screen.getByRole('button', { name: /changer de côté/i }))

    await waitFor(() =>
      expect(blockOrder()).toEqual(['scoreboard-block-team-2', 'scoreboard-block-team-1']),
    )

    fireEvent.click(screen.getByRole('button', { name: /quitter le mode plein écran/i }))

    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent))
      .toEqual(['Aigles', 'Tigres'])
  })

  it('should close the fullscreen scoreboard when native fullscreen is exited', async () => {
    renderCounter(game)

    fireEvent.click(screen.getByRole('button', { name: /^plein écran$/i }))
    expect(screen.getByTestId('fullscreen-scoreboard')).toBeInTheDocument()

    fireEvent(document, new Event('fullscreenchange'))

    await waitFor(() => expect(screen.queryByTestId('fullscreen-scoreboard')).not.toBeInTheDocument())
  })
})

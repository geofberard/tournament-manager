import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ThemeProvider, createTheme } from '@mui/material'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GameStatus } from '../../generated/api-client'
import type { Game } from '../../services/gamesService'
import { useAdminGamesPreferences } from '../../hooks/useAdminGamesPreferences'
import { AdminGamesTable } from './AdminGamesTable'

const game: Game = {
  contestants: [
    { team: { id: 'team-1', name: 'Tigres' } },
    { team: { id: 'team-2', name: 'Lynx' } },
  ],
  court: 'Terrain 1',
  id: 'game-1',
  phase: { id: 'phase-1', name: 'Brassage', order: 1, type: 'POOL' },
  phasePath: [
    { id: 'phase-root', name: 'Tournoi/2026', order: 1 },
    { id: 'phase-pools', name: 'Poules', order: 1, parentId: 'phase-root' },
    {
      id: 'phase-1',
      name: 'Brassage',
      order: 1,
      parentId: 'phase-pools',
      type: 'POOL',
    },
  ],
  referee: { id: 'team-3', name: 'Aigles' },
  score: { pointsByTeam: { 'team-1': 21, 'team-2': 18 } },
  status: GameStatus.Completed,
  time: new Date('2026-05-03T10:30:00.000Z'),
}

const renderTable = (
  games: Game[],
  onGameClick = vi.fn(),
  onScoreSave = vi.fn().mockResolvedValue(undefined),
  onSelectionChange = vi.fn(),
  selectedGameIds = new Set<string>(),
  onBulkEdit = vi.fn(),
  onBulkDelete = vi.fn().mockResolvedValue(undefined),
) => {
  function Table() {
    const { grid } = useAdminGamesPreferences(games)
    return (
      <AdminGamesTable
        grid={grid}
        games={games}
        onBulkDelete={onBulkDelete}
        onBulkEdit={onBulkEdit}
        onGameClick={onGameClick}
        onScoreSave={onScoreSave}
        onSelectionChange={onSelectionChange}
        selectedGameIds={selectedGameIds}
      />
    )
  }
  return render(
    <ThemeProvider theme={createTheme()}>
      <MemoryRouter><Table /></MemoryRouter>
    </ThemeProvider>,
  )
}

describe('AdminGamesTable', () => {
  afterEach(() => {
    cleanup()
    localStorage.clear()
  })

  it('should render games and visible columns', () => {
    // WHEN
    renderTable([game])

    // THEN
    expect(screen.getByRole('columnheader', { name: /Heure/ })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: /Score/ })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: /Terrain/ })).toBeInTheDocument()
    expect(screen.getByText('Terminé')).toBeInTheDocument()
    expect(screen.getByText('Tournoi/2026 › Poules')).toBeInTheDocument()
    expect(screen.getAllByText('Brassage')).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Modifier le score de Tigres' })).toHaveTextContent('21')
    expect(screen.getByRole('button', { name: 'Modifier le score de Lynx' })).toHaveTextContent('18')
    expect(screen.queryByText('Finale')).not.toBeInTheDocument()
  })

  it('should restore the persisted grid configuration', () => {
    // GIVEN
    localStorage.setItem(
      'admin-games-grid-state-v1',
      JSON.stringify({
        filter: { filterModel: { items: [], quickFilterValues: ['no-match'] } },
        columns: {
          columnVisibilityModel: {
            phase: false,
          },
        },
        pagination: {
          paginationModel: { pageSize: 25 },
        },
      }),
    )

    // WHEN
    renderTable([game])

    // THEN
    expect(screen.getByText('Tigres')).toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: /Phase/ })).not.toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: /Heure/ })).toBeInTheDocument()
  })

  it('sorts times chronologically across months', () => {
    renderTable([
      { ...game, time: new Date(2026, 4, 1, 13) },
      { ...game, id: 'early', court: 'Central', time: new Date(2026, 3, 30, 13) },
    ])
    fireEvent.click(screen.getByRole('columnheader', { name: /Heure/ }))
    expect(screen.getAllByRole('row')[1]).toHaveTextContent('Central')
  })

  it('should render games without a planned time', () => {
    // WHEN
    renderTable([{ ...game, time: undefined }])

    // THEN
    expect(screen.getByText('__/__/____ __:__')).toBeInTheDocument()
    expect(screen.queryByText('Horaire a definir')).not.toBeInTheDocument()
  })

  it('should render an empty state', () => {
    // WHEN
    renderTable([])

    // THEN
    expect(screen.getByText('Aucun match disponible.')).toBeInTheDocument()
  })

  it('should render a score when the game is not completed', () => {
    // WHEN
    renderTable([{ ...game, status: GameStatus.Scheduled }])

    // THEN
    expect(screen.getByRole('button', { name: 'Modifier le score de Tigres' })).toHaveTextContent('21')
    expect(screen.getByRole('button', { name: 'Modifier le score de Lynx' })).toHaveTextContent('18')
    expect(screen.queryByText('∅')).not.toBeInTheDocument()
  })

  it('should distinguish a pending score from an editable empty score', () => {
    const pending = {
      ...game,
      id: 'pending',
      contestants: [game.contestants[0], { rule: { sourceGameId: 'source', outcome: 'WINNER' as const } }],
      score: { pointsByTeam: {} },
      status: GameStatus.Scheduled,
    }
    const editable = { ...game, id: 'editable', score: { pointsByTeam: {} }, status: GameStatus.Scheduled }

    renderTable([pending, editable])

    expect(screen.getByLabelText('Saisie impossible tant que les équipes sont inconnues')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Provenance du participant en attente' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Saisir le score de Tigres contre Lynx/ })).toContainHTML('svg')
  })

  it('should notify when a game row is clicked', () => {
    // GIVEN
    const onGameClick = vi.fn()
    renderTable([game], onGameClick)

    // WHEN
    fireEvent.click(
      screen.getByRole('row', { name: /Brassage.*Tournoi\/2026 › Poules.*Tigres/ }),
    )

    // THEN
    expect(onGameClick).toHaveBeenCalledWith(game)
  })

  it('should edit a score without notifying a row click', () => {
    // GIVEN
    const onGameClick = vi.fn()
    renderTable([game], onGameClick)

    // WHEN
    fireEvent.click(screen.getByRole('button', { name: 'Modifier le score de Tigres' }))

    // THEN
    expect(screen.getByRole('textbox', { name: 'Score Tigres' })).toBeInTheDocument()
    expect(onGameClick).not.toHaveBeenCalled()
  })

  it('puts arbitration after selection even with a saved column order, without opening the row editor', () => {
    localStorage.setItem('admin-games-grid-state-v1', JSON.stringify({
      columns: {
        columnVisibilityModel: { phase: false },
        orderedFields: ['__check__', 'court', 'time'],
      },
    }))
    const onGameClick = vi.fn()
    renderTable([game], onGameClick)

    expect(screen.getAllByRole('columnheader')[1]).toHaveTextContent('Arbitrer')
    expect(screen.getAllByRole('columnheader')[2]).toHaveTextContent('Terrain')
    const refereeLink = screen.getByRole('link', { name: 'Arbitrer le match Tigres – Lynx' })
    expect(refereeLink).toHaveAttribute('href', '/admin/referee/game/game-1')
    fireEvent.click(refereeLink)

    expect(onGameClick).not.toHaveBeenCalled()
  })

  it('should notify when a game is selected without opening it', () => {
    // GIVEN
    const onGameClick = vi.fn()
    const onSelectionChange = vi.fn()
    renderTable([game], onGameClick, undefined, onSelectionChange)

    // WHEN
    fireEvent.click(screen.getByRole('checkbox', { name: 'Selectionner le match' }))

    // THEN
    expect(onSelectionChange).toHaveBeenCalledWith(new Set(['game-1']))
    expect(onGameClick).not.toHaveBeenCalled()
  })

  it('should display selection actions in the toolbar', () => {
    // GIVEN
    const onBulkEdit = vi.fn()
    const onBulkDelete = vi.fn().mockResolvedValue(undefined)
    renderTable(
      [game],
      undefined,
      undefined,
      undefined,
      new Set(['game-1']),
      onBulkEdit,
      onBulkDelete,
    )

    // WHEN
    fireEvent.click(screen.getByRole('button', { name: 'Modifier les matchs sélectionnés' }))

    // THEN
    expect(screen.getByText('1 match sélectionné')).toBeInTheDocument()
    expect(onBulkEdit).toHaveBeenCalledOnce()
    expect(screen.getByRole('button', { name: 'Supprimer' })).toBeInTheDocument()
  })
})

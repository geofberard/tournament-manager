import { getGameContestants, hasPendingContestants } from '../../services/gameContestants'
import { Box, Card, Chip, IconButton, Tooltip, Typography } from '@mui/material'
import SportsIcon from '@mui/icons-material/Sports'
import {
  DataGrid,
  GRID_CHECKBOX_SELECTION_FIELD,
  type GridColDef,
  type GridRowSelectionModel,
  useGridApiRef,
} from '@mui/x-data-grid'
import { useMemo } from 'react'
import { generatePath, Link } from 'react-router-dom'
import { frFR } from '@mui/x-data-grid/locales'
import { ADMIN_REFEREE_GAME_PATH } from '../../app/routes'
import type { useAdminGamesPreferences } from '../../hooks/useAdminGamesPreferences'
import { statusColorByValue, statusLabelByValue } from '../../services/gameStatus'
import type { Game } from '../../services/gamesService'
import { AdminGamesTableToolbar } from './AdminGamesTableToolbar'
import { ContestantSource } from './ContestantSource'
import { EditableGameScore } from './EditableGameScore'

const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'short',
  timeStyle: 'short',
})

type AdminGameRow = {
  court: string
  game: Game
  id: string
  phase: string
  gamePath: string
  position: number | null
  referee: string
  score: string
  status: Game['status']
  team1: string
  team2: string
  time?: Date
}

type AdminGamesTableProps = {
  columnsContainer?: HTMLDivElement | null
  grid: ReturnType<typeof useAdminGamesPreferences>['grid']
  sourceGames?: Game[]
  games: Game[]
  onBulkEdit: () => void
  onBulkDelete: () => Promise<void>
  onGameClick: (game: Game) => void
  onScoreSave: (game: Game, pointsByTeam: Record<string, number>) => Promise<void>
  onSelectionChange: (gameIds: Set<string>) => void
  selectedGameIds: Set<string>
}

const formatOptionalValue = (value?: string | null) => value?.trim() || '-'
const unsetTimeLabel = '__/__/____ __:__'
const arbitrationField = 'arbitrate'

const getTeamScore = (game: Game, teamId?: string) =>
  teamId && game.score?.pointsByTeam ? (game.score.pointsByTeam[teamId] ?? null) : null

const formatScore = (value: number | null) => (value === null ? '-' : value)

const formatGameScore = (team1Score: number | null, team2Score: number | null) =>
  `${formatScore(team1Score)} - ${formatScore(team2Score)}`

const toAdminGameRow = (game: Game): AdminGameRow => {
  const teams = getGameContestants(game)
  const team1 = teams[0]
  const team2 = teams[1]
  const team1Score = getTeamScore(game, team1?.teamId)
  const team2Score = getTeamScore(game, team2?.teamId)
  const hasScore = team1Score !== null || team2Score !== null

  return {
    court: game.court,
    game,
    id: game.id,
    phase: game.phase.name,
    gamePath: game.phasePath
      ?.filter(phase => phase.id !== game.phase.id)
      .map(phase => phase.name)
      .join(' › ') ?? '',
    position: game.position ?? null,
    referee: formatOptionalValue(game.referee?.name),
    score: hasPendingContestants(game) ? 'Saisie impossible' : hasScore ? formatGameScore(team1Score, team2Score) : 'À saisir',
    status: game.status,
    team1: team1?.teamId ? team1.name : 'En attente',
    team2: team2?.teamId ? team2.name : 'En attente',
    time: game.time ?? undefined,
  }
}

export const AdminGamesTable = ({
  columnsContainer,
  grid,
  games,
  sourceGames = games,
  onBulkDelete,
  onBulkEdit,
  onGameClick,
  onScoreSave,
  onSelectionChange,
  selectedGameIds,
}: AdminGamesTableProps) => {
  const apiRef = useGridApiRef()
  const { onDimensionsChange, initialState, ...gridProps } = grid
  const savedOrder = initialState.columns.orderedFields ?? []
  const orderedFields = [
    GRID_CHECKBOX_SELECTION_FIELD,
    arbitrationField,
    ...savedOrder.filter((field) => field !== GRID_CHECKBOX_SELECTION_FIELD && field !== arbitrationField),
  ]
  const rows = useMemo(() => games.map(toAdminGameRow), [games])
  const rowSelectionModel = useMemo<GridRowSelectionModel>(
    () => ({ ids: selectedGameIds, type: 'include' }),
    [selectedGameIds],
  )
  const columns = useMemo<GridColDef<AdminGameRow>[]>(
    () => [
      {
        field: arbitrationField,
        headerName: 'Arbitrer',
        width: 82,
        align: 'center',
        headerAlign: 'center',
        disableColumnMenu: true,
        filterable: false,
        resizable: false,
        sortable: false,
        renderCell: ({ row, hasFocus }) => hasPendingContestants(row.game) ? null : (
          <Tooltip title="Arbitrer">
            <IconButton
              component={Link}
              to={generatePath(ADMIN_REFEREE_GAME_PATH, { id: encodeURIComponent(row.id) })}
              aria-label={`Arbitrer le match ${row.team1} – ${row.team2}`}
              color="primary"
              onClick={(event) => event.stopPropagation()}
              tabIndex={hasFocus ? 0 : -1}
              sx={{ width: 44, height: 44 }}
            >
              <SportsIcon />
            </IconButton>
          </Tooltip>
        ),
      },
      {
        field: 'time',
        type: 'dateTime',
        valueFormatter: (value: Date | undefined) => value ? dateFormatter.format(value) : unsetTimeLabel,
        flex: 1,
        headerName: 'Heure',
        minWidth: 138,
      },
      {
        field: 'position',
        headerName: 'Position',
        type: 'number',
      },
      {
        field: 'phase',
        flex: 1,
        headerName: 'Phase',
        minWidth: 160,
        renderCell: ({ row }) => (
          <Box sx={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }}>
            <Typography variant="body2" fontWeight={700}>{row.phase}</Typography>
            {row.gamePath && (
              <Typography variant="caption" color="text.secondary">{row.gamePath}</Typography>
            )}
          </Box>
        ),
      },
      {
        field: 'court',
        headerName: 'Terrain',
        minWidth: 110,
        flex: 0.8,
      },
      {
        field: 'team1',
        renderCell: ({ row }) => (
          <ContestantSource name={row.game.contestants[0]?.team?.name}
            rule={row.game.contestants[0]?.rule} games={sourceGames} />
        ),
        flex: 1,
        headerName: 'Équipe 1',
        minWidth: 138,
      },
      {
        align: 'center',
        field: 'score',
        headerAlign: 'center',
        headerName: 'Score',
        minWidth: 120,
        renderCell: (params) => (
          <EditableGameScore
            game={params.row.game}
            onSave={(score) => onScoreSave(params.row.game, score)}
          />
        ),
        sortable: false,
      },
      {
        field: 'team2',
        renderCell: ({ row }) => (
          <ContestantSource name={row.game.contestants[1]?.team?.name}
            rule={row.game.contestants[1]?.rule} games={sourceGames} />
        ),
        flex: 1,
        headerName: 'Équipe 2',
        minWidth: 138,
      },
      {
        field: 'status',
        flex: 0.8,
        headerName: 'Statut',
        minWidth: 112,
        renderCell: ({ row }) => (
          <Chip size="small" variant="outlined" color={statusColorByValue[row.status]}
            label={statusLabelByValue[row.status]} />
        ),
      },
      {
        field: 'referee',
        flex: 1,
        headerName: 'Arbitre',
        minWidth: 150,
      },
    ],
    [onScoreSave, sourceGames],
  )

  return (
    <Card variant="outlined" sx={{ borderRadius: 3 }}>
      <DataGrid
        apiRef={apiRef}
        autoHeight
        checkboxSelection
        disableColumnFilter
        columns={columns}
        disableRowSelectionExcludeModel
        disableVirtualization={import.meta.env.MODE === 'test'}
        disableRowSelectionOnClick
        getRowHeight={() => 'auto'}
        {...gridProps}
        initialState={{ ...initialState, columns: { ...initialState.columns, orderedFields } }}
        onColumnWidthChange={() => onDimensionsChange(apiRef.current?.exportState().columns?.dimensions)}
        localeText={{
          ...frFR.components.MuiDataGrid.defaultProps.localeText,
          checkboxSelectionHeaderName: 'Selectionner les matchs',
          checkboxSelectionSelectAllRows: 'Selectionner tous les matchs',
          checkboxSelectionSelectRow: 'Selectionner le match',
          checkboxSelectionUnselectAllRows: 'Deselectionner tous les matchs',
          checkboxSelectionUnselectRow: 'Deselectionner le match',
          noRowsLabel: 'Aucun match disponible.',
        }}
        onRowClick={(params) => onGameClick(params.row.game)}
        onRowSelectionModelChange={(selectionModel) =>
          onSelectionChange(new Set(Array.from(selectionModel.ids, String)))
        }
        pageSizeOptions={[10, 25, 50]}
        rowSelectionModel={rowSelectionModel}
        rows={rows}
        showToolbar
        slots={{ toolbar: AdminGamesTableToolbar }}
        slotProps={{
          toolbar: {
            columnsContainer,
            onBulkDelete,
            onBulkEdit,
            onClearSelection: () => onSelectionChange(new Set()),
            selectedGameCount: selectedGameIds.size,
          },
        }}
        sx={{
          border: 0,
          '& [role="toolbar"]': {
            gap: 1,
            px: 2,
            bgcolor: 'action.hover',
          },
          '& .MuiDataGrid-cell': {
            alignItems: 'center',
            display: 'flex',
            py: 1,
          },
          '& .MuiDataGrid-row': {
            cursor: 'pointer',
          },
        }}
      />
    </Card>
  )
}

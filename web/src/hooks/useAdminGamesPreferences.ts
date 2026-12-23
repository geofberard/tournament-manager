import { getGameTeams } from '../services/courtSchedule'
import { useMemo } from 'react'
import type {
  GridColumnVisibilityModel, GridInitialState, GridPaginationModel, GridSortModel,
} from '@mui/x-data-grid'
import { usePersistedState } from './usePersistedState'
import type { Game } from '../services/gamesService'

export type GameFilters = {
  phaseId: string
  courts: string[]
  statuses: Game['status'][]
  teamId: string
}

export const emptyGameFilters: GameFilters = {
  phaseId: '',
  courts: [],
  statuses: [],
  teamId: '',
}

export function filterGames(games: Game[], filters: GameFilters) {
  const { phaseId, courts, statuses, teamId } = filters
  return games.filter((game) => {
    if (phaseId && game.phase.id !== phaseId && !game.phasePath?.some(({ id }) => id === phaseId)) return false
    if (courts.length && !courts.includes(game.court)) return false
    if (statuses.length && !statuses.includes(game.status)) return false
    return !teamId || getGameTeams(game).some(({ id }) => id === teamId)
  })
}

// Keep the v1 column, sort and pagination format so existing preferences carry over.
const storageKey = 'admin-games-grid-state-v1'

type Preferences = {
  filters: GameFilters
  columns: NonNullable<GridInitialState['columns']>
  density?: GridInitialState['density']
  pagination: { paginationModel: GridPaginationModel }
  sorting: { sortModel: GridSortModel }
}

const defaults: Preferences = {
  filters: emptyGameFilters,
  columns: { columnVisibilityModel: { position: false, referee: false } },
  pagination: { paginationModel: { page: 0, pageSize: 25 } },
  sorting: { sortModel: [{ field: 'position', sort: 'asc' }] },
}

function readPreferences(value: unknown): Preferences {
  if (!value || typeof value !== 'object') return defaults
  const { filters, columns, density, pagination, sorting } = value as Partial<Preferences>
  const { phaseId, teamId, courts, statuses } = filters ?? emptyGameFilters
  const { page, pageSize } = pagination?.paginationModel ?? defaults.pagination.paginationModel
  return {
    filters: {
      phaseId: typeof phaseId === 'string' ? phaseId : '',
      teamId: typeof teamId === 'string' ? teamId : '',
      courts: Array.isArray(courts) ? courts.filter(court => typeof court === 'string') : [],
      statuses: Array.isArray(statuses)
        ? statuses.filter(status => status === 'scheduled' || status === 'completed')
        : [],
    },
    columns: columns?.columnVisibilityModel ? columns : defaults.columns,
    density,
    pagination: { paginationModel: {
      page: Number.isInteger(page) && page >= 0 ? page : 0,
      pageSize: [10, 25, 50].includes(pageSize) ? pageSize : 25,
    } },
    sorting: Array.isArray(sorting?.sortModel) ? sorting : defaults.sorting,
  }
}

export function useAdminGamesPreferences(games: Game[]) {
  const [preferences, setPreferences] = usePersistedState(storageKey, defaults, readPreferences)
  const { filters, columns, density, pagination, sorting } = preferences
  const filteredGames = useMemo(() => filterGames(games, filters), [games, filters])

  const setFilters = (filters: GameFilters) => setPreferences(current => ({
    ...current,
    filters,
    pagination: { paginationModel: { ...current.pagination.paginationModel, page: 0 } },
  }))

  const grid = {
    initialState: { columns, density },
    columnVisibilityModel: columns.columnVisibilityModel,
    onColumnVisibilityModelChange: (columnVisibilityModel: GridColumnVisibilityModel) =>
      setPreferences(current => ({ ...current, columns: { ...current.columns, columnVisibilityModel } })),
    onDimensionsChange: (dimensions: Preferences['columns']['dimensions']) =>
      setPreferences(current => ({ ...current, columns: { ...current.columns, dimensions } })),
    paginationModel: pagination.paginationModel,
    onPaginationModelChange: (paginationModel: GridPaginationModel) =>
      setPreferences(current => ({ ...current, pagination: { paginationModel } })),
    sortModel: sorting.sortModel,
    onSortModelChange: (sortModel: GridSortModel) =>
      setPreferences(current => ({ ...current, sorting: { sortModel } })),
  }
  return { filters, setFilters, filteredGames, grid }
}

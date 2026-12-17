import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { emptyGameFilters, useAdminGamesPreferences, type GameFilters } from './useAdminGamesPreferences'

const filters: GameFilters = {
  phaseId: 'parent',
  teamId: 'team',
  courts: ['Central', 'Annexe'],
  statuses: ['scheduled'],
}

describe('useAdminGamesPreferences', () => {
  afterEach(() => localStorage.clear())

  it('restores filters and visibility together and resets only filters and the page', () => {
    const first = renderHook(() => useAdminGamesPreferences([]))
    const visibility = { court: false, referee: true }
    act(() => {
      first.result.current.setFilters(filters)
      first.result.current.grid.onColumnVisibilityModelChange(visibility)
      first.result.current.grid.onPaginationModelChange({ page: 2, pageSize: 10 })
      first.result.current.grid.onSortModelChange([{ field: 'time', sort: 'desc' }])
    })
    first.unmount()

    const second = renderHook(() => useAdminGamesPreferences([]))
    expect(second.result.current.filters).toEqual(filters)
    expect(second.result.current.grid.columnVisibilityModel).toEqual(visibility)
    expect(second.result.current.grid.paginationModel.page).toBe(2)
    act(() => second.result.current.setFilters(emptyGameFilters))
    second.unmount()

    const { result } = renderHook(() => useAdminGamesPreferences([]))
    expect(result.current.filters).toEqual(emptyGameFilters)
    expect(result.current.grid.columnVisibilityModel).toEqual(visibility)
    expect(result.current.grid.paginationModel).toEqual({ page: 0, pageSize: 10 })
    expect(result.current.grid.sortModel).toEqual([{ field: 'time', sort: 'desc' }])
  })

  it('restores defaults if storage is corrupted', () => {
    localStorage.setItem('admin-games-grid-state-v1', '{')
    const { result } = renderHook(() => useAdminGamesPreferences([]))
    expect(result.current.filters).toEqual(emptyGameFilters)
    expect(result.current.grid.columnVisibilityModel).toEqual({ position: false, referee: false })
  })
})

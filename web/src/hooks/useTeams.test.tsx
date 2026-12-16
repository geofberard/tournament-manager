import { act, renderHook, waitFor } from '@testing-library/react'
import { SWRConfig } from 'swr'
import { describe, expect, it, vi } from 'vitest'
import { useTeams } from './useTeams'
import * as teamsService from '../services/teamsService'

vi.mock('../services/teamsService', async () => {
  const actual = await vi.importActual<typeof teamsService>('../services/teamsService')
  return {
    ...actual,
    listTeams: vi.fn(),
  }
})

const listTeamsMock = vi.mocked(teamsService.listTeams)

const createWrapper = () => {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>{children}</SWRConfig>
  }
}

describe('useTeams', () => {
  it('should load and sort teams alphabetically', async () => {
    // GIVEN
    listTeamsMock.mockResolvedValueOnce([
      { id: 'team-2', name: 'Zebres' },
      { id: 'team-1', name: 'Aigles' },
    ])

    // WHEN
    const { result } = renderHook(() => useTeams(), { wrapper: createWrapper() })

    // THEN
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.errorMessage).toBeNull()
    expect(result.current.teams).toEqual([
      { id: 'team-1', name: 'Aigles' },
      { id: 'team-2', name: 'Zebres' },
    ])
  })

  it('should refresh check-in every ten seconds until unmounted', async () => {
    vi.useFakeTimers()
    try {
      const team = { id: 'team-1', name: 'Aigles', checkedIn: false }
      listTeamsMock.mockClear().mockResolvedValueOnce([team]).mockResolvedValueOnce([{ ...team, checkedIn: true }])
      const { result, unmount } = renderHook(() => useTeams({ refreshInterval: 10_000 }), {
        wrapper: createWrapper(),
      })

      await act(() => vi.advanceTimersByTimeAsync(9_999))
      expect(listTeamsMock).toHaveBeenCalledOnce()
      expect(result.current.teams[0].checkedIn).toBe(false)
      await act(() => vi.advanceTimersByTimeAsync(1))
      expect(result.current.teams[0].checkedIn).toBe(true)

      unmount()
      await vi.advanceTimersByTimeAsync(10_000)
      expect(listTeamsMock).toHaveBeenCalledTimes(2)
    } finally {
      vi.useRealTimers()
    }
  })

  it('should expose a readable error message when the request fails', async () => {
    // GIVEN
    listTeamsMock.mockRejectedValueOnce(new Error('API indisponible'))

    // WHEN
    const { result } = renderHook(() => useTeams(), { wrapper: createWrapper() })

    // THEN
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.teams).toEqual([])
    expect(result.current.errorMessage).toBe('API indisponible')
  })
})

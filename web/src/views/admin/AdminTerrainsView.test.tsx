import { act, cleanup, render, screen } from '@testing-library/react'
import { ThemeProvider, createTheme } from '@mui/material'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminTerrainsView } from './AdminTerrainsView'
import * as useGamesModule from '../../hooks/useGames'

vi.mock('../../hooks/useGames', () => ({
  useGames: vi.fn(),
}))

const useGamesMock = vi.mocked(useGamesModule.useGames)

const renderView = () => render(
  <ThemeProvider theme={createTheme()}>
    <AdminTerrainsView />
  </ThemeProvider>,
)

describe('AdminTerrainsView', () => {
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should update court occupancy when the scheduled time arrives', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2099-06-18T11:59:45Z'))
    useGamesMock.mockReturnValue({
      errorMessage: null,
      isLoading: false,
      games: [{
        id: 'game-1',
        position: 1,
        court: 'Terrain 1',
        status: 'scheduled',
        time: new Date('2099-06-18T12:00:00Z'),
        contestants: [
          { team: { id: 'team-1', name: 'Aigles' } },
          { team: { id: 'team-2', name: 'Lions' } },
        ],
        referee: { id: 'team-3', name: 'Panthères' },
        phase: { id: 'phase-1', type: 'POOL', name: 'Phase 1', order: 1 },
        score: { pointsByTeam: {} },
      }],
    })

    renderView()

    expect(screen.getByRole('heading', { name: 'Terrains' })).toBeInTheDocument()
    expect(screen.getByText('Terrain 1')).toBeInTheDocument()
    expect(screen.getByText('Aigles')).toBeInTheDocument()
    expect(screen.getByText('Lions')).toBeInTheDocument()
    expect(screen.getByText('Arbitre : Panthères')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByText('Libre')).toBeInTheDocument()
    expect(screen.getByText('0 en jeu · 1 libre')).toBeInTheDocument()
    act(() => { vi.advanceTimersByTime(30_000) })
    expect(screen.getByText('En jeu')).toBeInTheDocument()
    expect(screen.getByText('1 en jeu · 0 libre')).toBeInTheDocument()
  })

  it('should display a message when there are no games', () => {
    useGamesMock.mockReturnValue({ games: [], isLoading: false, errorMessage: null })
    renderView()
    expect(screen.getByText('Aucun match planifié sur les terrains.')).toBeInTheDocument()
  })

  it('should display loading and error states', () => {
    useGamesMock.mockReturnValue({
      errorMessage: 'Matchs indisponibles',
      isLoading: true,
      games: [],
    })

    renderView()

    expect(screen.getByText('Matchs indisponibles')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toBeInTheDocument()
  })
})

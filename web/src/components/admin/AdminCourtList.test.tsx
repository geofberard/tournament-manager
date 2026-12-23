import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AdminCourtList } from './AdminCourtList'
import { buildCourtSchedules } from '../../services/courtSchedule'
import type { Game } from '../../services/gamesService'

describe('AdminCourtList', () => {
  it('should group games by pitch and display current and upcoming matches', () => {
    const games: Game[] = [
      {
        id: 'game-1',
        position: 1,
        court: 'Terrain 1',
        status: 'scheduled',
        time: new Date('2020-06-18T10:00:00Z'),
        contestants: [{ team: { id: 't1', name: 'Aigles' } }, { team: { id: 't2', name: 'Lions' } }],
        referee: { id: 't7', name: 'Panthères' },
        phase: { id: 'phase-1', type: 'POOL', name: 'Phase 1', order: 1 },
        score: { pointsByTeam: {} },
      },
      {
        id: 'game-2',
        position: 2,
        court: 'Terrain 1',
        status: 'scheduled',
        time: new Date('2099-06-18T12:00:00Z'),
        contestants: [{ team: { id: 't3', name: 'Tigres' } }, { team: { id: 't4', name: 'Ours' } }],
        phase: { id: 'phase-1', type: 'POOL', name: 'Phase 1', order: 1 },
        score: { pointsByTeam: {} },
      },
      {
        id: 'game-3',
        position: 3,
        court: 'Terrain 2',
        status: 'completed',
        time: new Date('2026-06-18T08:00:00Z'),
        contestants: [{ team: { id: 't5', name: 'Loups' } }, { team: { id: 't6', name: 'Renards' } }],
        phase: { id: 'phase-1', type: 'POOL', name: 'Phase 1', order: 1 },
        score: { pointsByTeam: {} },
      },
    ]

    games.push({ ...games[1], id: 'game-4', position: 4, contestants: [{ team: { id: 't8', name: 'Koalas' } }, { team: { id: 't9', name: 'Pumas' } }] })
    render(<AdminCourtList schedules={buildCourtSchedules(games)} />)
    const row = screen.getByRole('button', { name: /Terrain 1/ })
    expect(screen.getByText('En jeu')).toBeInTheDocument()
    expect(screen.getByText('0 / 3')).toBeInTheDocument()
    expect(screen.queryByText('Koalas vs Pumas')).not.toBeInTheDocument()
    expect(screen.getByText('Arbitre : Panthères')).toBeInTheDocument()
    expect(screen.getByText('Arbitre : auto-arbitrage')).toBeInTheDocument()
    fireEvent.click(row)
    expect(row).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Koalas vs Pumas')).toBeInTheDocument()

    // Terrain 1
    expect(screen.getByText('Terrain 1')).toBeInTheDocument()
    expect(screen.getByText('Aigles')).toBeInTheDocument()
    expect(screen.getByText('Lions')).toBeInTheDocument()
    expect(screen.getByText('Arbitre : Panthères')).toBeInTheDocument()
    expect(screen.getByText('Tigres')).toBeInTheDocument()
    expect(screen.getByText('Ours')).toBeInTheDocument()
    expect(screen.getAllByText('Arbitre : auto-arbitrage')).toHaveLength(2)
    fireEvent.click(row)
    expect(screen.queryByText('Koalas vs Pumas')).not.toBeInTheDocument()

    expect(screen.getByText('Terrain 2')).toBeInTheDocument()
    expect(screen.getByText('Libre')).toBeInTheDocument()
    expect(screen.getByText('1 / 1')).toBeInTheDocument()
    expect(screen.queryByText('Loups')).not.toBeInTheDocument()
  })
})

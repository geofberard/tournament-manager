import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { useAdminGamesPreferences } from '../../hooks/useAdminGamesPreferences'
import type { Game } from '../../services/gamesService'
import { AdminGamesFilters } from './AdminGamesFilters'

const teams = [{ id: '1', name: 'Lynx' }, { id: '2', name: 'Tigres' }, { id: '3', name: 'Aigles' }]
const phase = { id: 'p', order: 1, name: 'Brassage' }
const game: Game = {
  id: 'a', court: 'Central', phase, status: 'scheduled', score: { pointsByTeam: {} },
  contestants: teams.slice(0, 2).map((team) => ({ team })), referee: teams[2],
}
const games: Game[] = [
  game,
  { ...game, id: 'b', court: 'Annexe', status: 'completed', referee: undefined },
  { ...game, id: 'c', contestants: [{ team: teams[0] }, { team: teams[2] }], referee: teams[1] },
]

function Filters({ mobile = false }: { mobile?: boolean }) {
  const { filters, filteredGames, setFilters } = useAdminGamesPreferences(games)
  return (
    <AdminGamesFilters games={games} teams={teams} phases={[phase]} count={filteredGames.length}
      isMobile={mobile} filters={filters} onChange={setFilters} />
  )
}

const select = (name: string, option: string) => {
  const input = screen.getByRole('combobox', { name })
  fireEvent.mouseDown(input)
  fireEvent.click(screen.getByRole('option', { name: option }))
  fireEvent.keyDown(input, { key: 'Escape' })
}

describe('AdminGamesFilters', () => {
  afterEach(() => {
    cleanup()
    localStorage.clear()
  })

  it('combines multiple courts, status and either contestant without matching referees', () => {
    render(<Filters />)
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    select('Terrain', 'Central')
    expect(screen.getByText('2 matchs sur 3')).toBeInTheDocument()
    select('Terrain', 'Annexe')
    expect(screen.getByText('3 matchs sur 3')).toBeInTheDocument()
    select('Statut', 'Planifié')
    select('Équipe', 'Tigres')
    expect(screen.getByText('1 match sur 3')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser' }))
    expect(screen.getByText('3 matchs sur 3')).toBeInTheDocument()
  })

  it('allows removing an active filter outside the mobile drawer', async () => {
    render(<Filters mobile />)
    fireEvent.click(screen.getByRole('button', { name: 'Filtrer les matchs' }))
    select('Statut', 'Terminé')
    fireEvent.click(screen.getByRole('button', { name: 'Voir 1 match sur 3' }))
    const chip = await screen.findByRole('button', { name: 'Terminé' })
    fireEvent.click(within(chip).getByTestId('CancelIcon'))
    expect(screen.getByText('3 matchs sur 3')).toBeInTheDocument()
  })
})

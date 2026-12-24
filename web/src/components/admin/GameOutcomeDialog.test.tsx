import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import type { Game } from '../../services/gamesService'
import { GameOutcomeDialog } from './GameOutcomeDialog'

afterEach(cleanup)

it('should reopen the saved link and allow its outcome to be changed', () => {
  // GIVEN
  const onConfirm = vi.fn()
  const game: Game = {
    id: '12', court: 'Central', phase: { id: 'finals', name: 'Demi-finales', order: 1 },
    contestants: [], status: 'scheduled', score: { pointsByTeam: {} },
  }
  render(<GameOutcomeDialog games={[game]} teams={[]} participant={1} rule={{ sourceGameId: '12', outcome: 'LOSER' }}
    onClose={vi.fn()} onConfirm={onConfirm} />)
  expect(screen.getByRole('combobox', { name: 'Match source' })).toHaveTextContent('Demi-finales · Central · Horaire à définir')
  expect(screen.getByRole('radio', { name: 'Perdant' })).toBeChecked()

  // WHEN
  fireEvent.click(screen.getByRole('radio', { name: 'Vainqueur' }))
  fireEvent.click(screen.getByRole('button', { name: 'Valider' }))

  // THEN
  expect(onConfirm).toHaveBeenCalledWith({ sourceGameId: '12', outcome: 'WINNER' })
})

it('should narrow the source menu and require a new selection when filters exclude the linked match', () => {
  // GIVEN
  const team = { id: 'lynx', name: 'Lynx' }
  const game: Game = {
    id: '12', court: 'Central', phase: { id: 'finals', name: 'Demi-finales', order: 1 },
    contestants: [{ team }], status: 'scheduled', score: { pointsByTeam: {} },
  }
  render(<GameOutcomeDialog games={[game, { ...game, id: '13', court: 'Annexe', contestants: [] }]}
    teams={[team]} participant={1} rule={{ sourceGameId: '12', outcome: 'WINNER' }}
    onClose={vi.fn()} onConfirm={vi.fn()} />)

  // WHEN
  const court = screen.getByRole('combobox', { name: 'Terrain' })
  fireEvent.mouseDown(court)
  fireEvent.click(screen.getByRole('option', { name: 'Annexe' }))
  fireEvent.keyDown(court, { key: 'Escape' })

  // THEN
  expect(screen.getByRole('status')).toHaveTextContent('1 match sur 2')
  expect(screen.getByRole('button', { name: 'Valider' })).toBeDisabled()
  fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Match source' }))
  expect(screen.getAllByRole('option')).toHaveLength(1)
  fireEvent.click(screen.getAllByRole('option')[0])
  expect(screen.getByRole('button', { name: 'Valider' })).toBeEnabled()

  fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Équipe' }))
  fireEvent.click(screen.getByRole('option', { name: 'Lynx' }))
  expect(screen.getByText('Aucun match ne correspond aux filtres sélectionnés.')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Valider' })).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser' }))
  expect(screen.getByRole('status')).toHaveTextContent('2 matchs sur 2')
})

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import type { Game } from '../../services/gamesService'
import { ContestantSource } from './ContestantSource'

afterEach(cleanup)

const source: Game = {
  id: 'private-uuid', phase: { id: 'semi', name: 'Demi-finales', order: 1 },
  contestants: [{ team: { id: 't1', name: 'Tigres' } }, { team: { id: 't2', name: 'Lynx' } }],
  court: 'Terrain 2', time: new Date('2026-05-03T14:30:00'), status: 'scheduled', score: { pointsByTeam: {} },
}

it('should expose the source match on focus without displaying its identifier', async () => {
  // GIVEN
  render(<ContestantSource games={[source]} rule={{ sourceGameId: source.id, outcome: 'WINNER' }} />)

  // WHEN
  fireEvent.focus(screen.getByRole('button', { name: 'Provenance du participant en attente' }))

  // THEN
  const preview = await screen.findByRole('tooltip')
  expect(preview).toHaveTextContent('Vainqueur attendu')
  expect(preview).toHaveTextContent('Tigres – Lynx')
  expect(preview).toHaveTextContent('Demi-finales')
  expect(preview).toHaveTextContent('Terrain 2')
  expect(preview).toHaveTextContent('14:30')
  expect(document.body).not.toHaveTextContent('private-uuid')
})

it('should open the loser preview on tap and handle an unavailable source', async () => {
  // GIVEN
  render(<ContestantSource games={[]} rule={{ sourceGameId: 'missing', outcome: 'LOSER' }} />)

  // WHEN
  fireEvent.click(screen.getByRole('button', { name: 'Provenance du participant en attente' }))

  // THEN
  expect(await screen.findByRole('tooltip')).toHaveTextContent('Perdant attendu')
  expect(screen.getByRole('tooltip')).toHaveTextContent('Informations du match source indisponibles.')
})

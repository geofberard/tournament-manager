import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { GameContestantChoice } from '../../generated/api-client'
import type { Game } from '../../services/gamesService'
import { GameParticipantField } from './GameParticipantField'

const teams = [{ id: 'team-1', name: 'Tigres' }, { id: 'team-2', name: 'Lynx' }]
const sourceGames: Game[] = [{
  id: 'semifinal',
  phase: { id: 'phase-1', name: 'Demi-finale', order: 1 },
  court: 'Terrain 2',
  status: 'scheduled',
  score: { pointsByTeam: {} },
  contestants: teams.map((team) => ({ team })),
}]

const renderParticipant = (contestant: GameContestantChoice, index = 0, score?: number) => {
  const onSelectTeam = vi.fn()
  const onEditLink = vi.fn()
  const onScoreInput = vi.fn()
  const onScoreChange = vi.fn(() => onScoreInput)
  render(<GameParticipantField
    contestant={contestant}
    index={index}
    teams={teams}
    sourceGames={sourceGames}
    score={score}
    scoreDisabled={!contestant.teamId}
    onSelectTeam={onSelectTeam}
    onEditLink={onEditLink}
    onScoreChange={onScoreChange}
  />)
  return { onSelectTeam, onEditLink, onScoreChange, onScoreInput }
}

describe('GameParticipantField', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('should offer direct team selection and a match link for an empty participant', () => {
    const { onSelectTeam, onEditLink } = renderParticipant({})

    expect(screen.getByRole('combobox', { name: 'Participant 1' })).toHaveTextContent('Choisir une équipe')
    expect(screen.getByText('OU')).toBeInTheDocument()
    expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument()
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Participant 1' }))
    fireEvent.click(screen.getByRole('option', { name: 'Lynx' }))
    expect(onSelectTeam).toHaveBeenCalledWith('team-2')
    fireEvent.click(screen.getByRole('button', { name: 'Lier à un autre match' }))
    expect(onEditLink).toHaveBeenCalledOnce()
  })

  it('should show a direct team with an editable score', () => {
    const { onScoreChange, onScoreInput } = renderParticipant({ teamId: 'team-1' }, 1, 21)

    expect(screen.getByRole('combobox', { name: 'Participant 2' })).toHaveTextContent('Tigres')
    expect(screen.getByRole('button', { name: 'Lier à un match' })).toBeInTheDocument()
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Score Equipe 2' }), { target: { value: '22' } })
    expect(onScoreChange).toHaveBeenCalledWith('team-1')
    expect(onScoreInput).toHaveBeenCalledOnce()
  })

  it('should show the source immediately without a score when the rule is pending', () => {
    const { onEditLink, onSelectTeam } = renderParticipant({ rule: { sourceGameId: 'semifinal', outcome: 'WINNER' } })

    expect(screen.getByRole('group', { name: 'Participant 1' })).toHaveTextContent('Vainqueur attendu')
    expect(screen.getByRole('group', { name: 'Participant 1' })).toHaveTextContent('Tigres – Lynx')
    expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Modifier le lien' }))
    expect(onEditLink).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: 'Choisir une équipe' }))
    fireEvent.click(screen.getByRole('option', { name: 'Lynx' }))
    expect(onSelectTeam).toHaveBeenCalledWith('team-2')
  })

  it('should expand a resolved rule and keep its score available', () => {
    const { onScoreChange } = renderParticipant({
      teamId: 'team-1', rule: { sourceGameId: 'semifinal', outcome: 'WINNER' },
    }, 0, 21)
    const field = screen.getByRole('button', { name: 'Afficher la règle du participant 1' })

    expect(field).toHaveTextContent('Tigres')
    expect(field).toHaveTextContent('Issu d’une règle')
    expect(field).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('spinbutton', { name: 'Score Equipe 1' })).toHaveValue(21)
    fireEvent.click(field)
    expect(field).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Vainqueur attendu du match')).toBeInTheDocument()
    expect(onScoreChange).toHaveBeenCalledWith('team-1')
  })
})

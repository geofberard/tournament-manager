import { describe, expect, it } from 'vitest'
import {
  GameContestantChoiceFromJSON, GameContestantChoiceToJSON,
  GameContestantSlotFromJSON, GameContestantSlotToJSON,
} from '../generated/api-client'
import type { Game } from './apiClient'
import { getGameContestantChoices, getGameContestants, hasPendingContestants } from './gameContestants'

const team = { id: 'team_1', name: 'Tigres' }
const game: Game = {
  id: 'finale',
  phase: { id: 'phase_1', name: 'Finale', order: 1 },
  court: 'Central',
  status: 'scheduled',
  contestants: [{ team }],
  score: { pointsByTeam: {} },
}

describe('gameContestants', () => {
  it('should display the ordered teams of a game without outcome rules', () => {
    expect(getGameContestants(game)).toEqual([{ key: 'slot:0', name: team.name, teamId: team.id }])
    expect(hasPendingContestants(game)).toBe(false)
  })

  it('should identify a pending contestant and preserve its rule and slot order', () => {
    const mixedGame: Game = {
      ...game,
      contestants: [
        { rule: { sourceGameId: 'demi-finale', outcome: 'WINNER' } },
        { team },
      ],
    }

    expect(hasPendingContestants(mixedGame)).toBe(true)
    expect(getGameContestants(mixedGame)).toEqual([
      { key: 'slot:0', name: 'Vainqueur du match demi-finale' },
      { key: 'slot:1', name: team.name, teamId: team.id },
    ])
    expect(getGameContestantChoices(mixedGame)).toEqual([
      { rule: { sourceGameId: 'demi-finale', outcome: 'WINNER' } }, { teamId: 'team_1' },
    ])
  })
  it('should round trip both generated request and response variants', () => {
    const choices = [
      { teamId: 'team_1' },
      { rule: { sourceGameId: 'game_1', outcome: 'WINNER' } },
    ]
    const slots = [
      { team },
      { rule: { sourceGameId: 'game_1', outcome: 'LOSER' } },
    ]
    for (const choice of choices) {
      expect(GameContestantChoiceToJSON(GameContestantChoiceFromJSON(choice))).toEqual(choice)
    }
    for (const slot of slots) {
      expect(GameContestantSlotToJSON(GameContestantSlotFromJSON(slot))).toEqual(slot)
    }
  })

  it('should display the known team and retain its origin rule', () => {
    const rule = { sourceGameId: 'game_1', outcome: 'WINNER' as const }
    const resolved = { ...game, contestants: [{ team, rule }] }
    expect(hasPendingContestants(resolved)).toBe(false)
    expect(getGameContestants(resolved)).toEqual([{ key: 'slot:0', name: team.name, teamId: team.id }])
    expect(getGameContestantChoices(resolved)).toEqual([{ teamId: team.id, rule }])
  })

})

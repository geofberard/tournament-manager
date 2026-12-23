import { GameOutcome, type GameContestantChoice } from '../generated/api-client'
import type { Game } from './apiClient'

export const hasPendingContestants = (game: Game) =>
  game.contestants.some((slot) => !slot.team)

export const formatGameOutcome = (outcome: GameOutcome, sourceGameId: string) =>
  `${outcome === GameOutcome.Winner ? 'Vainqueur' : 'Perdant'} du match ${sourceGameId}`

export const getGameContestants = (game: Game) =>
  game.contestants.map((slot, index) => slot.team ?? ({
    id: `pending:${game.id}:${index}`,
    name: slot.rule ? formatGameOutcome(slot.rule.outcome, slot.rule.sourceGameId) : 'Équipe à confirmer',
  }))

export const getGameContestantChoices = (game: Game): GameContestantChoice[] =>
  game.contestants.map((slot) => ({ teamId: slot.team?.id, rule: slot.rule }))

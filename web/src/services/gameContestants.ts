import { GameOutcome, type GameContestantChoice } from '../generated/api-client'
import type { Game } from './apiClient'

export const hasPendingContestants = (game: Game) =>
  game.contestants.some((slot) => !slot.team)

export const formatGameOutcome = (outcome: GameOutcome, sourceGameId: string) =>
  `${outcome === GameOutcome.Winner ? 'Vainqueur' : 'Perdant'} du match ${sourceGameId}`

export type ContestantView = {
  key: string
  name: string
  teamId?: string
}

export const getGameContestants = (game: Game): ContestantView[] =>
  game.contestants.map(({ team, rule }, index) => {
    const key = `slot:${index}`
    if (team) return { key, name: team.name, teamId: team.id }
    return { key, name: rule ? formatGameOutcome(rule.outcome, rule.sourceGameId) : 'Équipe à confirmer' }
  })

export const getGameContestantChoices = (game: Game): GameContestantChoice[] =>
  game.contestants.map((slot) => ({ teamId: slot.team?.id, rule: slot.rule }))

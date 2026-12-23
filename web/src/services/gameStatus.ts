import { GameStatus } from '../generated/api-client'
import { hasPendingContestants } from './gameContestants'
import type { Game } from './gamesService'

export type DisplayedGameStatus = 'scheduled' | 'in_progress' | 'completed'

export const statusLabelByValue: Record<DisplayedGameStatus, string> = {
  completed: 'Terminé',
  in_progress: 'En cours',
  scheduled: 'Planifié',
}

export const statusColorByValue: Record<DisplayedGameStatus, 'default' | 'info' | 'success'> = {
  completed: 'default',
  in_progress: 'success',
  scheduled: 'info',
}

export const countPendingGamesBefore = (game: Game, allGames: Game[]) => {
  if (game.position == null) return undefined
  const targetPosition = game.position

  return allGames.filter((candidate) =>
    candidate.court === game.court &&
    candidate.status !== GameStatus.Completed &&
    !hasPendingContestants(candidate) &&
    candidate.position != null &&
    candidate.position < targetPosition,
  ).length
}

export const getDisplayedGameStatus = (
  game: Game,
  allGames: Game[],
  now = new Date(),
): DisplayedGameStatus => {
  if (game.status === GameStatus.Completed) return 'completed'
  if (hasPendingContestants(game)) return 'scheduled'

  const firstScheduledGameOnCourt = allGames
    .filter((candidate) =>
      candidate.court === game.court && candidate.status === GameStatus.Scheduled && !hasPendingContestants(candidate),
    )
    .sort((left, right) => {
      const positionDifference =
        (left.position ?? Number.MAX_SAFE_INTEGER) -
        (right.position ?? Number.MAX_SAFE_INTEGER)

      return positionDifference || left.id.localeCompare(right.id)
    })[0]

  const startsInFuture = game.time != null && new Date(game.time).getTime() > now.getTime()

  return firstScheduledGameOnCourt?.id === game.id && !startsInFuture
    ? 'in_progress'
    : 'scheduled'
}

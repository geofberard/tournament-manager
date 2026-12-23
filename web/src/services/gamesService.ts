import type {
  BulkGameChanges,
  CreateGameRequest,
  GameContestantChoice,
  GameScore,
  GenerateMultiPoolGamesRequest,
  GeneratePoolGamesRequest,
  UpdateGameRequest,
} from '../generated/api-client'
import { getApiErrorCode, UserFacingError } from './apiError'
import { gamesApi, scoresApi, type Game } from './apiClient'

export type { Game }
export type { BulkGameChanges }
export type PoolGamesPayload = GeneratePoolGamesRequest
export type MultiPoolGamesPayload = GenerateMultiPoolGamesRequest
export type GamePayload = {
  contestants: GameContestantChoice[]
  court: string
  phaseId: string
  pointsByTeam: Record<string, number> | null
  refereeId?: string
  time?: Date
}

export const listGames = async (): Promise<Game[]> => gamesApi.listGames()

export const getGameById = async (gameId: string): Promise<Game> => gamesApi.getGameById({ gameId })

const toContestantChoice = ({ teamId, rule }: GameContestantChoice): GameContestantChoice =>
  rule ? { rule } : { teamId }

export const createGame = async (gamePayload: GamePayload): Promise<Game> => {
  const createGameRequest: CreateGameRequest = {
    contestants: gamePayload.contestants.map(toContestantChoice),
    court: gamePayload.court,
    phaseId: gamePayload.phaseId,
    refereeId: gamePayload.refereeId,
    time: gamePayload.time,
  }

  return gamesApi.createGame({ createGameRequest }).catch(rethrowGameWriteError) as Promise<Game>
}

export const updateGame = async (gameId: string, gamePayload: GamePayload): Promise<Game> => {
  const updateGameRequest: UpdateGameRequest = {
    contestants: gamePayload.contestants.map(toContestantChoice),
    court: gamePayload.court,
    phaseId: gamePayload.phaseId,
    refereeId: gamePayload.refereeId,
    time: gamePayload.time,
  }

  return gamesApi.updateGame({ gameId, updateGameRequest }).catch(rethrowGameWriteError) as Promise<Game>
}

export const bulkUpdateGames = async (
  gameIds: Set<string>,
  changes: BulkGameChanges,
): Promise<Game[]> =>
  gamesApi.bulkUpdateGames({
    bulkUpdateGamesRequest: { changes, gameIds },
  }) as Promise<Game[]>

export const generatePoolGames = async (generatePoolGamesRequest: PoolGamesPayload): Promise<Game[]> =>
  gamesApi.generatePoolGames({ generatePoolGamesRequest }) as Promise<Game[]>

export const generateMultiPoolGames = async (generateMultiPoolGamesRequest: MultiPoolGamesPayload): Promise<Game[]> =>
  gamesApi.generateMultiPoolGames({ generateMultiPoolGamesRequest }) as Promise<Game[]>

export const deleteGame = async (gameId: string): Promise<void> =>
  gamesApi.deleteGame({ gameId }).catch(rethrowGameWriteError)

export const upsertGameScore = async (
  gameId: string,
  pointsByTeam: Record<string, number>,
): Promise<GameScore> =>
  scoresApi.upsertGameScore({
    gameId,
    upsertGameScoreRequest: { pointsByTeam },
  }).catch(rethrowGameWriteError)

export const deleteGameScore = async (gameId: string): Promise<void> =>
  scoresApi.deleteGameScore({ gameId })

const gameWriteMessages: Record<string, string> = {
  INVALID_CONTESTANTS: 'Sélectionnez deux participants.',
  GAME_NOT_FOUND: 'Le match n’existe plus.',
  TEAM_NOT_FOUND: 'Une équipe sélectionnée n’existe plus.',
  PHASE_NOT_FOUND: 'La phase sélectionnée n’existe plus.',
  SOURCE_GAME_NOT_FOUND: 'Le match source n’existe plus.',
  GAME_DEPENDENCY_CYCLE: 'Un match ne peut pas dépendre de son propre résultat, même indirectement.',
  GAME_IN_USE: 'Ce match est utilisé comme source par un autre match.',
  GAME_CONTESTANTS_PENDING: 'Les deux équipes doivent être connues pour saisir le score.',
  INVALID_GAME_SCORE: 'Renseignez un score valide pour chaque équipe du match.',
}

async function rethrowGameWriteError(error: unknown): Promise<never> {
  const code = await getApiErrorCode(error)
  if (code && gameWriteMessages[code]) throw new UserFacingError(gameWriteMessages[code])
  throw error
}

import useSWR from 'swr'
import { listGames, type Game } from '../services/gamesService'
import { sortGamesByPosition } from '../services/gameOrdering'

const GAMES_KEY = '/api/games'

const loadGames = async () => sortGamesByPosition(await listGames())

export function useGames(options?: { refreshInterval?: number }) {
  const { data, error, isLoading } = useSWR<Game[]>(GAMES_KEY, loadGames, options)

  return {
    errorMessage: error instanceof Error ? error.message : error ? 'Le chargement des matchs a echoue.' : null,
    games: data ?? [],
    isLoading,
  }
}

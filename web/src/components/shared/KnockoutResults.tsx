import { useId } from 'react'
import { Alert, Box, CircularProgress, Paper, Stack, Typography } from '@mui/material'
import { GameStatus } from '../../generated/api-client'
import { useGames } from '../../hooks/useGames'
import { getGameTeams } from '../../services/courtSchedule'
import { getDisplayedGameStatus } from '../../services/gameStatus'
import type { Game } from '../../services/gamesService'
import type { Bracket } from '../../services/phaseHierarchy'
import type { Team } from '../../services/teamsService'
import { GameCard } from './GameCard'

type KnockoutResultsProps = {
  brackets: Bracket[]
  currentTeam?: Team
  showAllResults?: boolean
}

type BracketCardProps = {
  bracket: Bracket
  gamesByPhaseId: Map<string, Game[]>
  allGames: Game[]
}

const BracketCard = ({ bracket, gamesByPhaseId, allGames }: BracketCardProps) => {
  const titleId = useId()
  const phases = bracket.rounds.length === 0 || gamesByPhaseId.has(bracket.phase.id)
    ? [bracket.phase, ...bracket.rounds]
    : bracket.rounds
  const rounds = phases.map((phase) => ({ phase, games: gamesByPhaseId.get(phase.id) ?? [] }))
  const bracketGames = rounds.flatMap((round) => round.games)
  const completedCount = bracketGames.filter((game) => game.status === GameStatus.Completed).length

  return (
    <Paper component="section" aria-labelledby={titleId} variant="outlined" sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: 2 }}>
      <Stack direction="row" alignItems="baseline" justifyContent="space-between" gap={1} sx={{ mb: 1.5 }}>
        <Typography id={titleId} component="h2" variant="h6" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
          {bracket.phase.name}
        </Typography>
        {bracketGames.length > 0 ? (
          <Typography variant="caption" color="text.secondary">
            {completedCount} / {bracketGames.length} {bracketGames.length === 1 ? 'match joué' : 'matchs joués'}
          </Typography>
        ) : null}
      </Stack>
      <Stack direction="row" gap={1.25} sx={{ overflowX: 'auto', scrollSnapType: 'x proximity', pb: 1 }}>
        {rounds.map(({ phase, games }) => (
          <Stack
            key={phase.id}
            role="group"
            aria-label={phase.name}
            spacing={0.75}
            sx={{ flex: '1 0 12.5rem', minWidth: 0, scrollSnapAlign: 'start' }}
          >
            {phase.id !== bracket.phase.id || rounds.length > 1 ? (
              <Box sx={{ p: 1, borderRadius: 1.5, bgcolor: 'action.hover', textAlign: 'center' }}>
                <Typography component="h3" variant="subtitle2" sx={{ fontWeight: 800, overflowWrap: 'anywhere' }}>
                  {phase.name}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {games.length} {games.length === 1 ? 'match' : 'matchs'}
                </Typography>
              </Box>
            ) : null}
            {games.length === 0 ? (
              <Typography variant="body2" color="text.secondary">Aucun match</Typography>
            ) : games.map((game) => (
              <GameCard
                compact
                key={game.id}
                game={game}
                displayedStatus={getDisplayedGameStatus(game, allGames)}
              />
            ))}
          </Stack>
        ))}
      </Stack>
    </Paper>
  )
}

export const KnockoutResults = ({ brackets, currentTeam, showAllResults }: KnockoutResultsProps) => {
  const { games, errorMessage, isLoading } = useGames()

  if (isLoading) {
    return (
      <Stack direction="row" justifyContent="center" sx={{ py: 3 }}>
        <CircularProgress aria-label="Chargement des matchs à élimination directe" />
      </Stack>
    )
  }

  if (errorMessage) {
    return <Alert severity="error">Le chargement des matchs à élimination directe a échoué.</Alert>
  }

  const gamesByPhaseId = new Map<string, Game[]>()
  const teamPhaseIds = new Set<string>()
  for (const game of games) {
    const phaseId = game.phase.id
    const phaseGames = gamesByPhaseId.get(phaseId) ?? []
    phaseGames.push(game)
    gamesByPhaseId.set(phaseId, phaseGames)

    if (currentTeam && getGameTeams(game).some((team) => team.id === currentTeam.id)) {
      teamPhaseIds.add(phaseId)
    }
  }

  const visibleBrackets = !currentTeam || showAllResults ? brackets : brackets.filter(({ phase, rounds }) =>
    teamPhaseIds.has(phase.id) || rounds.some((round) => teamPhaseIds.has(round.id)),
  )

  if (visibleBrackets.length === 0) {
    return <Alert severity="info">Aucun match à élimination directe n’est disponible pour cette équipe.</Alert>
  }

  return (
    <Stack spacing={2} sx={{ minWidth: 0 }}>
      {visibleBrackets.map((bracket) => (
        <BracketCard
          key={bracket.phase.id}
          bracket={bracket}
          gamesByPhaseId={gamesByPhaseId}
          allGames={games}
        />
      ))}
    </Stack>
  )
}

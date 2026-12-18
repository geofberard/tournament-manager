import { Alert, Box, CircularProgress, FormControlLabel, Stack, Switch, Typography } from '@mui/material'
import { blue } from '@mui/material/colors'
import SportsVolleyballIcon from '@mui/icons-material/SportsVolleyball'
import { GameList } from '../../components/shared/GameList'
import { PageTitle } from '../../components/shared/PageTitle'
import { GameStatus } from '../../generated/api-client'
import { useGames } from '../../hooks/useGames'
import { usePersistedState } from '../../hooks/usePersistedState'
import { sortGamesByPosition } from '../../services/gameOrdering'
import { getDisplayedGameStatus } from '../../services/gameStatus'
import type { Team } from '../../services/teamsService'

type TeamGamesViewProps = {
  currentTeam: Team
}

const teamGamesFilterStorageKey = 'team-games-show-only-team-games'

const GameSectionHeader = ({ title, color }: { title: string; color: string }) => (
  <Stack direction="row" alignItems="center" gap={0.75}>
    <Box aria-hidden="true" sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: color }} />
    <Typography component="h2" sx={{ fontSize: '1rem', fontWeight: 800 }}>
      {title}
    </Typography>
  </Stack>
)

export const TeamGamesView = ({ currentTeam }: TeamGamesViewProps) => {
  const { errorMessage: gamesErrorMessage, games, isLoading: isGamesLoading } = useGames()
  const [showOnlyTeamGames, setShowOnlyTeamGames] = usePersistedState(
    teamGamesFilterStorageKey,
    false,
    (value) => value === true,
  )

  const teamGames = games.filter((game) =>
    Array.from(game.contestants).some((team) => team.id === currentTeam.id),
  )
  const teamPhaseIds = new Set(teamGames.map((game) => game.phase.id))
  const phaseGames = games.filter((game) => teamPhaseIds.has(game.phase.id))
  const displayedGames = showOnlyTeamGames
    ? phaseGames.filter((game) => teamGames.includes(game) || game.referee?.id === currentTeam.id)
    : phaseGames
  const displayedStatus = (game: (typeof games)[number]) => getDisplayedGameStatus(game, games)
  const teamOngoingRefereeGames = games.filter((game) =>
    game.referee?.id === currentTeam.id && displayedStatus(game) === 'in_progress',
  )
  const ongoingGames = [
    ...teamOngoingRefereeGames,
    ...sortGamesByPosition(displayedGames.filter((game) =>
      displayedStatus(game) === 'in_progress' && game.referee?.id !== currentTeam.id,
    )),
  ]
  const upcomingGames = sortGamesByPosition(
    displayedGames.filter((game) => displayedStatus(game) === 'scheduled'),
  )
  const completedGames = sortGamesByPosition(
    displayedGames.filter((game) => game.status === GameStatus.Completed),
  )

  return (
    <Stack spacing={3}>
      <PageTitle
        title="Matchs"
        icon={<SportsVolleyballIcon />}
        actions={!isGamesLoading && !gamesErrorMessage ? (
          <FormControlLabel
            control={(
              <Switch
                checked={showOnlyTeamGames}
                onChange={(event) => setShowOnlyTeamGames(event.target.checked)}
                size="small"
                color="secondary"
                slotProps={{ input: { role: 'switch' } }}
              />
            )}
            label="Mes matchs"
            sx={{
              m: 0,
              minHeight: 44,
              '& .MuiFormControlLabel-label': { fontSize: '0.875rem', fontWeight: 700 },
            }}
          />
        ) : null}
      />

      {isGamesLoading ? (
        <Stack direction="row" justifyContent="center" sx={{ py: 3 }}>
          <CircularProgress />
        </Stack>
      ) : null}

      {gamesErrorMessage ? (
        <Alert severity="warning">
          La liste des matchs est indisponible pour le moment.
        </Alert>
      ) : null}

      {ongoingGames.length > 0 ? (
        <Stack spacing={1}>
          <GameSectionHeader title="En cours" color={blue[700]} />
          <GameList
            errorMessage={gamesErrorMessage}
            games={ongoingGames}
            allGames={games}
            isLoading={isGamesLoading}
            currentTeam={currentTeam}
          />
        </Stack>
      ) : null}

      {upcomingGames.length > 0 ? (
        <Stack spacing={1}>
          <GameSectionHeader title="À venir" color="secondary.dark" />
          <GameList
            errorMessage={gamesErrorMessage}
            games={upcomingGames}
            allGames={games}
            isLoading={isGamesLoading}
            currentTeam={currentTeam}
            showWaitingGamesCount
          />
        </Stack>
      ) : null}

      {completedGames.length > 0 ? (
        <Stack spacing={1}>
          <GameSectionHeader title="Terminés" color="text.secondary" />
          <GameList
            errorMessage={gamesErrorMessage}
            games={completedGames}
            allGames={games}
            isLoading={isGamesLoading}
            currentTeam={currentTeam}
          />
        </Stack>
      ) : null}
    </Stack>
  )
}

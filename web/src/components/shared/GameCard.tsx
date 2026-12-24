import { getGameContestants, hasPendingContestants } from '../../services/gameContestants'
import { useId } from 'react'
import { alpha, Box, ButtonBase, Card, Stack, Typography } from '@mui/material'
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { useNavigate } from 'react-router-dom'
import { GameStatus, type Team } from '../../generated/api-client'
import { TEAM_REFEREE_GAME_PATH } from '../../app/routes'
import type { Game } from '../../services/gamesService'
import { formatGameTime, getTeamPoints, getWinnerId, hasScore } from '../../services/courtSchedule'
import { statusLabelByValue, type DisplayedGameStatus } from '../../services/gameStatus'

type GameCardProps = {
  game: Game
  currentTeam?: Team
  displayedStatus: DisplayedGameStatus
  waitingGamesCount?: number
  compact?: boolean
}

export const GameCard = ({ game, currentTeam, displayedStatus, waitingGamesCount, compact = false }: GameCardProps) => {
  const navigate = useNavigate()
  const refereeLabelId = useId()
  const teams = getGameContestants(game)
  const isReferee = currentTeam != null && game.referee?.id === currentTeam.id
  const isContestant = teams.some((team) => currentTeam != null && team.teamId === currentTeam.id)
  const isCompleted = game.status === GameStatus.Completed
  const isOngoing = !isCompleted && displayedStatus === 'in_progress'
  const showScore = isCompleted && hasScore(game)
  const winnerId = isCompleted ? getWinnerId(game) : null
  const time = formatGameTime(game)
  const parentPhases = game.phasePath?.filter((phase) => phase.id !== game.phase.id) ?? []
  const waitingLabel = displayedStatus === 'scheduled' && waitingGamesCount != null
    ? waitingGamesCount === 0
      ? 'Prochain sur ce terrain'
      : `${waitingGamesCount} match${waitingGamesCount > 1 ? 's' : ''} d’attente`
    : null

  const refereeLabel = isCompleted
    ? undefined
    : game.referee ? `Arb. ${game.referee.name}` : 'Auto-arbitrage'

  const canEnterScore = !hasPendingContestants(game) && isOngoing && (isReferee || (!game.referee && isContestant))
  const scoreActionLabel = canEnterScore
    ? (isReferee ? 'Ouvrir l’arbitrage' : 'Saisir le score')
    : undefined

  return (
    <Card
      component="article"
      variant="outlined"
      sx={{
        borderRadius: compact ? 2 : 2.5,
        borderColor: 'divider',
        ...(isOngoing && { borderLeftWidth: 3, borderLeftColor: 'secondary.main' }),
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
      }}
    >
      <Stack
        component="header"
        spacing={0.5}
        sx={{
          px: compact ? 1 : 1.5,
          pt: compact ? 0.75 : 1.25,
          pb: 0.75,
          bgcolor: 'action.hover',
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        {!compact && parentPhases.length > 0 ? (
          <Stack
            component="ol"
            role="list"
            aria-label="Phases parentes"
            direction="row"
            useFlexGap
            flexWrap="wrap"
            sx={{ m: 0, p: 0, listStyle: 'none', columnGap: 0.625, rowGap: 0.25 }}
          >
            {parentPhases.map((phase, index) => (
              <Stack
                component="li"
                key={phase.id}
                direction="row"
                alignItems="baseline"
                gap={0.625}
                sx={{ minWidth: 0 }}
              >
                {index > 0 ? (
                  <Box component="span" aria-hidden="true" sx={{ color: 'secondary.dark', fontSize: '0.75rem' }}>
                    ›
                  </Box>
                ) : null}
                <Typography
                  variant="caption"
                  sx={{ minWidth: 0, color: 'text.secondary', fontWeight: 600, lineHeight: 1.35, overflowWrap: 'anywhere' }}
                >
                  {phase.name}
                </Typography>
              </Stack>
            ))}
          </Stack>
        ) : null}

        <Stack direction="row" alignItems="flex-end" justifyContent="space-between" gap={0.75}>
          <Typography sx={{
              minWidth: 0,
              fontSize: compact ? '0.75rem' : '0.875rem',
              fontWeight: 800,
              lineHeight: 1.3,
              overflowWrap: 'anywhere',
            }}>
            {compact ? statusLabelByValue[displayedStatus] : game.phase.name}
          </Typography>
          {game.court || time ? (
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="flex-end"
              useFlexGap
              flexWrap="wrap"
              gap={0.5}
              sx={{ minWidth: 0, maxWidth: '55%', textAlign: 'right', color: 'text.secondary' }}
            >
              {game.court ? (
                <Typography variant="caption" sx={{ minWidth: 0, fontWeight: 700, overflowWrap: 'anywhere' }}>
                  {game.court}
                </Typography>
              ) : null}
              {time ? (
                <Box
                  component="time"
                  dateTime={game.time?.toISOString()}
                  sx={(theme) => ({
                    px: 0.75,
                    py: 0.25,
                    borderRadius: 1,
                    bgcolor: alpha(theme.palette.secondary.main, 0.26),
                    color: 'text.primary',
                    fontSize: theme.typography.caption.fontSize,
                    fontWeight: 800,
                    fontVariantNumeric: 'tabular-nums',
                    whiteSpace: 'nowrap',
                  })}
                >
                  {time}
                </Box>
              ) : null}
            </Stack>
          ) : null}
        </Stack>
      </Stack>

      <Box component="ul" sx={{ listStyle: 'none', m: 0, px: compact ? 1 : 1.5, pt: 0.5, pb: compact ? 0.75 : 1.25 }}>
        {[teams[0], teams[1]].map((team, index) => {
          const isWinner = winnerId != null && team?.teamId === winnerId
          const points = team ? getTeamPoints(game, team.teamId) : null

          return (
            <Box
              component="li"
              key={team?.key ?? index}
              sx={{
                display: 'flex',
                alignItems: 'stretch',
                minHeight: compact ? 28 : 32,
                '& + li .MuiTypography-root': { borderTop: 1, borderColor: 'divider' },
              }}
            >
              <Typography
                component="span"
                sx={{
                  display: 'block',
                  alignContent: 'center',
                  flex: '1 1 auto',
                  minWidth: 0,
                  py: 0.5,
                  mr: showScore ? 1 : 0,
                  overflowWrap: 'anywhere',
                  fontSize: compact ? '0.8125rem' : '0.9375rem',
                  lineHeight: 1.3,
                  fontWeight: isWinner ? 800 : 650,
                  color: winnerId && !isWinner ? 'text.secondary' : 'text.primary',
                }}
              >
                {team?.name ?? (compact ? 'À déterminer' : '?')}
                {isWinner ? (
                  <Box
                    component="span"
                    role="img"
                    aria-label="Vainqueur"
                    sx={{ ml: 0.625, color: 'secondary.dark', fontSize: '0.7em' }}
                  >
                    ◆
                  </Box>
                ) : null}
              </Typography>
              {showScore ? (
                <Box
                  component="span"
                  sx={(theme) => ({
                    display: 'grid',
                    placeItems: 'center',
                    flex: compact ? '0 0 2rem' : '0 0 2.75rem',
                    bgcolor: 'primary.main',
                    color: isWinner ? 'secondary.light' : 'primary.contrastText',
                    fontSize: compact ? '0.9375rem' : '1.0625rem',
                    fontVariantNumeric: 'tabular-nums',
                    fontWeight: 850,
                    ...(index === 0
                      ? { borderRadius: '6px 6px 0 0' }
                      : {
                          borderRadius: '0 0 6px 6px',
                          borderTop: 1,
                          borderColor: alpha(theme.palette.primary.contrastText, 0.22),
                        }),
                  })}
                >
                  {points ?? '–'}
                </Box>
              ) : null}
            </Box>
          )
        })}
      </Box>

      {waitingLabel || refereeLabel ? (
        <Stack
          component={canEnterScore ? ButtonBase : 'div'}
          aria-label={scoreActionLabel}
          aria-describedby={canEnterScore ? refereeLabelId : undefined}
          onClick={canEnterScore ? () => navigate(TEAM_REFEREE_GAME_PATH.replace(':id', game.id)) : undefined}
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          useFlexGap
          gap={0.75}
          sx={(theme) => ({
            width: '100%',
            px: compact ? 1 : waitingLabel ? 1.25 : 1.5,
            py: 0.75,
            borderTop: 1,
            borderColor: 'divider',
            textAlign: 'left',
            bgcolor: waitingLabel ? alpha(theme.palette.secondary.main, 0.18) : 'background.paper',
            ...(canEnterScore && {
              minHeight: 44,
              bgcolor: alpha(theme.palette.secondary.main, 0.09),
              '&:hover': { bgcolor: alpha(theme.palette.secondary.main, 0.16) },
              '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: '-2px' },
            }),
          })}
        >
          {refereeLabel ? (
            <Typography
              id={canEnterScore ? refereeLabelId : undefined}
              variant="caption"
              sx={{
                minWidth: 0,
                color: 'text.secondary',
                fontWeight: 600,
                letterSpacing: waitingLabel ? 0 : undefined,
                overflowWrap: 'anywhere',
              }}
            >
              {refereeLabel}
            </Typography>
          ) : null}
          {waitingLabel ? (
            <Stack
              direction="row"
              alignItems="center"
              gap={0.5}
              sx={{ flexShrink: 0, maxWidth: '55%', ml: 'auto', color: 'text.primary' }}
            >
              <AccessTimeOutlinedIcon sx={{ flexShrink: 0, fontSize: '0.875rem' }} />
              <Typography variant="caption" sx={{ fontWeight: 800, letterSpacing: 0 }}>{waitingLabel}</Typography>
            </Stack>
          ) : null}
          {scoreActionLabel ? (
            <Stack
              component="span"
              direction="row"
              alignItems="center"
              gap={0.75}
              sx={{ ml: 'auto', flexShrink: 0, color: 'text.primary' }}
            >
              <Typography variant="caption" sx={{ fontWeight: 800 }}>{scoreActionLabel}</Typography>
              <ChevronRightIcon
                sx={(theme) => ({
                  fontSize: '1.25rem',
                  borderRadius: '50%',
                  bgcolor: alpha(theme.palette.secondary.main, 0.36),
                })}
              />
            </Stack>
          ) : null}
        </Stack>
      ) : null}
    </Card>
  )
}

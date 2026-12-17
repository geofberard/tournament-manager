import { useState } from 'react'
import { Box, ButtonBase, Chip, LinearProgress, Stack, Typography } from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import type { CourtSchedule } from '../../services/courtSchedule'
import { adminCourtLayout } from './adminCourtLayout'
import { AdminCourtMatch } from './AdminCourtMatch'

export const AdminCourtRow = ({ schedule }: { schedule: CourtSchedule }) => {
  const [expanded, setExpanded] = useState(false)
  const { court, currentGame, upcomingGames, completedGames } = schedule
  const [next, ...later] = upcomingGames
  const done = completedGames.length
  const total = done + upcomingGames.length + Number(Boolean(currentGame))
  const canExpand = later.length > 0
  const finished = done === total

  return (
    <Box component="li" sx={{ borderTop: 1, borderColor: 'divider', overflowWrap: 'anywhere' }}>
      <Box component={canExpand ? ButtonBase : 'div'}
        {...(canExpand && {
          onClick: () => setExpanded(!expanded),
          'aria-expanded': expanded,
        })}
        sx={{
          ...adminCourtLayout, width: '100%', textAlign: 'left',
          ...(canExpand && { '&:hover, &.Mui-focusVisible': { bgcolor: 'action.hover' } }),
        }}
      >
        <Typography component="span" variant="body2" fontWeight={700}>{court}</Typography>
        <Chip
          component="span"
          size="small"
          label={currentGame ? 'En jeu' : 'Libre'}
          color={currentGame ? 'success' : 'default'}
          sx={{ justifySelf: 'start', fontWeight: 700 }}
        />
        <AdminCourtMatch game={currentGame} label="En cours" />
        {finished ? (
          <Typography component="span" variant="body2" color="text.secondary" sx={{ display: { xs: 'none', md: 'block' } }}>
            Programme terminé
          </Typography>
        ) : <AdminCourtMatch game={next} label="À suivre" />}
        <Box component="span" sx={{ gridArea: { xs: '1 / 3', md: 'auto' }, textAlign: 'center' }}>
          <Typography component="span" variant="caption" fontWeight={700}>{done} / {total}</Typography>
          <LinearProgress
            aria-label={`Matchs terminés sur ${court}`}
            variant="determinate"
            value={100 * done / total}
            sx={{ borderRadius: 2, bgcolor: 'action.hover' }}
          />
        </Box>
        {canExpand && (
          <ExpandMoreIcon sx={{ gridArea: { xs: '1 / 4', md: 'auto' }, transform: expanded ? 'rotate(180deg)' : undefined }} />
        )}
      </Box>
      {expanded && canExpand && (
        <Stack spacing={0.75} sx={{ px: 2, py: 1.25, bgcolor: 'action.hover' }}>
          <Typography variant="caption" fontWeight={700}>Suite du programme</Typography>
          {later.map(game => <AdminCourtMatch key={game.id} game={game} />)}
        </Stack>
      )}
    </Box>
  )
}

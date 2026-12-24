import { getGameContestants } from '../../services/gameContestants'
import { Box, Typography } from '@mui/material'
import { formatGameTime } from '../../services/courtSchedule'
import type { Game } from '../../services/gamesService'

export const AdminCourtMatch = ({ game, label }: { game?: Game | null, label?: string }) => {
  if (!game) return <Box component="span" sx={{ display: { xs: 'none', md: 'block' } }}>—</Box>

  const time = formatGameTime(game)
  const teams = getGameContestants(game)
  const stacked = Boolean(label)

  return (
    <Box component="span" sx={{
      gridColumn: { xs: '1 / -1', md: 'auto' },
      display: 'grid',
      gridTemplateColumns: stacked ? { xs: '56px minmax(0, 1fr)', md: '44px minmax(0, 1fr)' } : 'auto 1fr',
      alignItems: 'start',
      textAlign: 'left',
    }}>
      <Box component="span" color="text.secondary">
        {label && (
          <Typography component="span" variant="caption" sx={{ display: { xs: 'block', md: 'none' } }}>
            {label}
          </Typography>
        )}
        {time && (
          <Typography component="span" variant="body2" sx={{ mr: 1, fontVariantNumeric: 'tabular-nums' }}>
            {time}
          </Typography>
        )}
      </Box>
      <Typography component="span" variant="body2" fontWeight={600} lineHeight={1.35}>
        {stacked && teams.length > 0
          ? teams.map(team => (
            <Typography key={team.key} component="span" variant="inherit" display="block" noWrap title={team.name}>
              {team.name}
            </Typography>
          ))
          : teams.map(team => team.name).join(' vs ') || 'Équipes à déterminer'}
      </Typography>
      <Typography component="span" variant="caption" color="text.secondary" lineHeight={1.3} sx={{ gridColumn: stacked ? 2 : '1 / -1' }}>
        Arbitre : {game.referee?.name ?? 'auto-arbitrage'}
      </Typography>
    </Box>
  )
}

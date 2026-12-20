import { CircularProgress, Stack, Typography } from '@mui/material'
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined'
import RoomOutlinedIcon from '@mui/icons-material/RoomOutlined'
import SportsVolleyballOutlinedIcon from '@mui/icons-material/SportsVolleyballOutlined'
import { Navigate, useParams } from 'react-router-dom'
import { GameCounter } from '../../components/shared/GameCounter'
import { PageTitle } from '../../components/shared/PageTitle'
import { useGame } from '../../hooks/useGame'
import { formatGameTime } from '../../services/courtSchedule'

export const RefereeGameView = ({ returnPath }: { returnPath: string }) => {
  const { id } = useParams<{ id?: string }>()
  const { game, isLoading } = useGame(id) ?? { game: null, isLoading: false }

  if (!id || (!isLoading && !game)) {
    return <Navigate to={returnPath} replace />
  }

  const parentPhases = game?.phasePath?.filter((phase) => phase.id !== game.phase?.id) ?? []

  return (
    <Stack gap={{ xs: 1.5, sm: 2 }} sx={{ maxWidth: 640, mx: 'auto' }}>
      {isLoading ? (
        <>
          <PageTitle title="Arbitrage" icon={<SportsVolleyballOutlinedIcon />} />
          <Stack alignItems="center" sx={{ py: 3 }}>
            <CircularProgress />
          </Stack>
        </>
      ) : game && (
        <GameCounter
          key={game.id}
          game={game}
          returnPath={returnPath}
          renderHeader={(scorekeeperAction) => (
            <PageTitle title="Arbitrage" icon={<SportsVolleyballOutlinedIcon />} actions={scorekeeperAction} />
          )}
          matchDetails={
            <Stack
              component="header"
              gap={0.25}
              sx={{ px: 1.5, py: 1, bgcolor: 'action.hover', borderBottom: 1, borderColor: 'divider' }}
            >
              {parentPhases.length > 0 && (
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 650, overflowWrap: 'anywhere' }}>
                  {parentPhases.map((phase) => phase.name).join(' › ')}
                </Typography>
              )}
              <Stack direction="row" alignItems="baseline" justifyContent="space-between" flexWrap="wrap" gap={0.75}>
                <Typography component="h2" sx={{ fontSize: '0.9375rem', fontWeight: 800, overflowWrap: 'anywhere' }}>
                  {game.phase?.name ?? 'Phase inconnue'}
                </Typography>
                <Stack direction="row" flexWrap="wrap" gap={1} sx={{ color: 'text.secondary' }}>
                  <Stack direction="row" alignItems="center" gap={0.375}>
                    <RoomOutlinedIcon sx={{ fontSize: 15 }} />
                    <Typography variant="caption">{game.court || 'Terrain inconnu'}</Typography>
                  </Stack>
                  <Stack direction="row" alignItems="center" gap={0.375}>
                    <AccessTimeOutlinedIcon sx={{ fontSize: 15 }} />
                    <Typography variant="caption">{formatGameTime(game) ?? '--:--'}</Typography>
                  </Stack>
                </Stack>
              </Stack>
            </Stack>
          }
        />
      )}
    </Stack>
  )
}

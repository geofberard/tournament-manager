import { useEffect, useState } from 'react'
import { Alert, CircularProgress, Stack, Typography } from '@mui/material'
import StadiumOutlinedIcon from '@mui/icons-material/StadiumOutlined'
import { AdminCourtList } from '../../components/admin/AdminCourtList'
import { AdminPageTitle } from '../../components/admin/AdminPageTitle'
import { useGames } from '../../hooks/useGames'
import { buildCourtSchedules } from '../../services/courtSchedule'

const refreshInterval = 30_000

export const AdminTerrainsView = () => {
  const { games, isLoading, errorMessage } = useGames({ refreshInterval })
  // Un horaire peut être atteint même si les données renvoyées par le serveur restent identiques.
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), refreshInterval)
    return () => window.clearInterval(timer)
  }, [])

  const schedules = buildCourtSchedules(games, now)
  const occupied = schedules.filter(({ currentGame }) => currentGame).length
  const free = schedules.length - occupied

  return (
    <Stack spacing={3}>
      <AdminPageTitle
        title="Terrains"
        icon={<StadiumOutlinedIcon />}
        count={isLoading || errorMessage ? undefined : schedules.length}
        actions={schedules.length > 0 && (
          <Typography variant="body2" color="text.secondary" fontWeight={600}>
            {occupied} en jeu · {free} libre{free > 1 ? 's' : ''}
          </Typography>
        )}
      />
      {errorMessage && <Alert severity="error">{errorMessage}</Alert>}
      {isLoading ? (
        <Stack alignItems="center" justifyContent="center" sx={{ minHeight: 240 }}>
          <CircularProgress />
        </Stack>
      ) : schedules.length > 0 ? (
        <AdminCourtList schedules={schedules} />
      ) : !errorMessage && (
        <Alert severity="info">Aucun match planifié sur les terrains.</Alert>
      )}
    </Stack>
  )
}

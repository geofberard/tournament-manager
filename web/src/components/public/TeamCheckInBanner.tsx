import { Box, LinearProgress, Paper, Stack, Typography } from '@mui/material'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import WarningIcon from '@mui/icons-material/Warning'
import { useTeams } from '../../hooks/useTeams'
import { PUBLIC_REFRESH_INTERVAL } from '../../services/courtSchedule'

export const TeamCheckInBanner = () => {
  const { teams, errorMessage } = useTeams({ refreshInterval: PUBLIC_REFRESH_INTERVAL })
  if (errorMessage || !teams.length) return null

  const confirmed = teams.filter((team) => team.checkedIn).length
  if (confirmed === teams.length) return null

  const percentage = Math.floor(100 * confirmed / teams.length)

  return (
    <Paper component="section" aria-label="Présence des équipes" variant="outlined" sx={{ mb: 3, p: 2.5, borderRadius: 3 }}>
      <Stack direction="row" alignItems="center" spacing={2} aria-live="polite">
        <Typography component="h2" variant="h5" fontWeight={700} sx={{ flex: 1 }}>
          Présence des équipes
        </Typography>
        <Typography variant="h6">{confirmed} sur {teams.length} confirmées</Typography>
        <Typography variant="h4" fontWeight={800} color="success.dark">{percentage} %</Typography>
      </Stack>
      <LinearProgress
        aria-label="Présences confirmées"
        color="success"
        variant="determinate"
        value={percentage}
        sx={{ height: 9, borderRadius: 5, bgcolor: 'grey.200', mt: 1, mb: 2 }}
      />
      <Box
        component="ul"
        sx={{
          m: 0, p: 0, listStyle: 'none', display: 'grid', gap: 1,
          gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))',
        }}
      >
        {teams.map((team) => (
          <Stack
            component="li"
            key={team.id}
            direction="row"
            alignItems="center"
            spacing={1}
            sx={{
              px: 2, py: 1.5, borderRadius: 2,
              bgcolor: team.checkedIn ? '#eaf6ef' : '#ffebee',
              color: team.checkedIn ? 'success.dark' : 'error.dark',
            }}
          >
            {team.checkedIn
              ? <CheckCircleIcon titleAccess="Présence confirmée" color="success" />
              : <WarningIcon color="error" titleAccess="Équipe attendue à la table de marque" />}
            <Typography fontSize={17} fontWeight={600} sx={{ overflowWrap: 'anywhere' }}>{team.name}</Typography>
          </Stack>
        ))}
      </Box>
      <Typography sx={{ mt: 2 }}>
        <strong>Votre équipe est en rouge ?</strong> Passez nous voir à la table de marque.
      </Typography>
    </Paper>
  )
}

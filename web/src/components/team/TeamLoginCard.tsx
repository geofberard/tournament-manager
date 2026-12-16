import { useState } from 'react'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import {
  Alert,
  Card,
  CardContent,
  CardMedia,
  CircularProgress,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  type SelectChangeEvent,
  Typography,
} from '@mui/material'
import scufMiniature from '../../assets/scuf-miniature.png'
import type { Team } from '../../services/teamsService'

type TeamLoginCardProps = {
  currentTeam: Team | null
  errorMessage: string | null
  isLoading: boolean
  onTeamChange: (event: SelectChangeEvent<string>) => void
  teams: Team[]
}

export const TeamLoginCard = ({
  currentTeam,
  errorMessage,
  isLoading,
  onTeamChange,
  teams,
}: TeamLoginCardProps) => {
  const [lockedTeamId, setLockedTeamId] = useState<string | null>(null)
  const showCheckInNotice = teams.some((team) => team.id === lockedTeamId && !team.checkedIn)

  const handleChange = (event: SelectChangeEvent<string>) => {
    const team = teams.find(({ id }) => id === event.target.value)
    if (team && !team.checkedIn) {
      setLockedTeamId(team.id)
      return
    }

    setLockedTeamId(null)
    onTeamChange(event)
  }

  return (
    <>
      <Card sx={{ maxWidth: '400px', width: '100%' }} elevation={5}>
        <CardMedia
          component="img"
          alt="VolleyBall"
          image={scufMiniature}
          title=""
        />
        <CardContent sx={{ textAlign: 'center', p: 4 }}>
          {isLoading ? <CircularProgress /> : null}

          {errorMessage ? (
            <Alert severity="error" sx={{ textAlign: 'left' }}>
              {errorMessage}
            </Alert>
          ) : null}

          {!isLoading && !errorMessage ? (
            <FormControl fullWidth>
              <InputLabel id="team-selector-label">Choisir une équipe</InputLabel>
              <Select
                labelId="team-selector-label"
                value={currentTeam?.id ?? ''}
                label="Choisir une équipe"
                onChange={handleChange}
              >
                <MenuItem value="">
                  <em>Aucune</em>
                </MenuItem>
                {teams.map((team) => (
                  <MenuItem
                    key={team.id}
                    value={team.id}
                    aria-label={team.checkedIn ? team.name : `${team.name}, enregistrement requis`}
                    sx={{ gap: 1, color: team.checkedIn ? 'text.primary' : 'text.secondary' }}
                  >
                    <Typography component="span" sx={{ flex: 1, whiteSpace: 'normal', overflowWrap: 'anywhere' }}>
                      {team.name}
                    </Typography>
                    {!team.checkedIn && <LockOutlinedIcon fontSize="small" />}
                  </MenuItem>
                ))}
              </Select>
              {showCheckInNotice && (
                <Alert severity="info" role="status" sx={{ mt: 1.5, borderRadius: 2, textAlign: 'left' }}>
                  Merci de vous enregistrer à la table de marque.
                </Alert>
              )}
            </FormControl>
          ) : null}

          {!isLoading && !errorMessage && currentTeam ? (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
              Équipe sélectionnée : {currentTeam.name}
            </Typography>
          ) : null}
        </CardContent>
      </Card>

      {!isLoading && !errorMessage && teams.length === 0 ? (
        <Alert severity="info" sx={{ mt: 2, maxWidth: '400px', width: '100%' }}>
          Aucune équipe disponible.
        </Alert>
      ) : null}
    </>
  )
}

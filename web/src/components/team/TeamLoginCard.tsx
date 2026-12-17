import { MobileTeamPicker } from './MobileTeamPicker'
import { useState } from 'react'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import {
  Alert,
  Box,
  Button,
  Drawer,
  Link,
  CircularProgress,
  FormControl,
  MenuItem,
  Select,
  useMediaQuery,
  useTheme,
  Typography,
} from '@mui/material'
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import HelpOutlineIcon from '@mui/icons-material/HelpOutline'
import type { Team } from '../../services/teamsService'

type TeamLoginCardProps = {
  currentTeam: Team | null
  errorMessage: string | null
  isLoading: boolean
  onTeamChange: (teamId: string) => void
  teams: Team[]
}

export const TeamLoginCard = ({
  currentTeam,
  errorMessage,
  isLoading,
  onTeamChange,
  teams,
}: TeamLoginCardProps) => {
  const mobile = useMediaQuery(useTheme().breakpoints.down('md'))
  const [helpOpen, setHelpOpen] = useState(false)
  const [lockedTeamId, setLockedTeamId] = useState<string | null>(null)
  const showCheckInNotice = teams.some((team) => team.id === lockedTeamId && !team.checkedIn)

  const handleChange = (teamId: string) => {
    const team = teams.find(({ id }) => id === teamId)
    if (team && !team.checkedIn) {
      setLockedTeamId(team.id)
      return
    }

    setLockedTeamId(null)
    onTeamChange(teamId)
  }

  return (
    <>
      <Box component="p" sx={{ m: 0, mb: { xs: 3, md: 4 }, color: '#606064', lineHeight: 1.65 }}>
        Retrouvez vos matchs, vos résultats et vos arbitrages.
      </Box>
      {isLoading ? <CircularProgress aria-label="Chargement des équipes" /> : errorMessage ? (
        <Alert severity="error">{errorMessage}</Alert>
      ) : teams.length === 0 ? (
        <Alert severity="info">Aucune équipe disponible.</Alert>
      ) : (
        <FormControl fullWidth>
          {mobile ? (
            <MobileTeamPicker teams={teams} onSelect={handleChange} />
          ) : (
            <Select
              className="login-action"
              inputProps={{ 'aria-label': 'Choisir une équipe' }}
              value={currentTeam?.id ?? ''}
              displayEmpty
              renderValue={() => currentTeam?.name ?? 'Choisir une équipe'}
              IconComponent={ExpandMoreIcon}
              onChange={(event) => handleChange(event.target.value)}
              sx={{
                '& .MuiSelect-select': { pl: 7 },
                '& .MuiSelect-icon': { right: 16 },
              }}
            >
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
          )}
          <GroupsOutlinedIcon sx={{ position: 'absolute', top: 20, left: 20, color: 'white', pointerEvents: 'none' }} />
          {showCheckInNotice && (
            <Alert severity="info" role="status" sx={{ mt: 1.5, borderRadius: 2, textAlign: 'left' }}>
              Merci de vous enregistrer à la table de marque.
            </Alert>
          )}
        </FormControl>
      )}
      {!isLoading && !errorMessage && currentTeam && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          Équipe sélectionnée : {currentTeam.name}
        </Typography>
      )}
      <Box sx={{ mt: { xs: 3, md: 4 }, pt: { xs: 2, md: 3 }, textAlign: { xs: 'center', md: 'left' }, borderTop: '1px solid #e6e6e6' }}>
        <Link
          component="button"
          type="button"
          aria-haspopup="dialog"
          color="inherit"
          underline="hover"
          onClick={() => setHelpOpen(true)}
          sx={{
            display: 'inline-flex', gap: 1, alignItems: 'center', minHeight: 44,
            fontSize: 14, fontWeight: 700, fontFamily: 'inherit',
          }}
        >
          Mon équipe n’apparaît pas ? <HelpOutlineIcon fontSize="small" />
        </Link>
      </Box>
      <Drawer
        anchor="bottom"
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        slotProps={{
          paper: {
            className: 'login-drawer',
            role: 'dialog', 'aria-modal': true, 'aria-labelledby': 'team-help-title',
            sx: {
              mx: 'auto', maxWidth: 520, borderRadius: '24px 24px 0 0',
              p: 3, pb: 'max(24px, env(safe-area-inset-bottom))',
            },
          },
        }}
      >
        <Box component="h2" id="team-help-title" sx={{ m: 0, fontSize: 22 }}>Besoin d’aide ?</Box>
        <Box sx={{ color: '#606064', lineHeight: 1.6 }}>
          <p>Vérifiez que votre équipe est bien inscrite au tournoi et que votre présence a été confirmée à la table de marque.</p>
          <p>Si votre équipe n’apparaît toujours pas, contactez l’organisation.</p>
        </Box>
        <Button
          variant="contained"
          disableElevation
          onClick={() => setHelpOpen(false)}
          sx={{ minHeight: 48, borderRadius: 3, font: 'inherit', fontWeight: 700, textTransform: 'none' }}
        >
          Fermer
        </Button>
      </Drawer>
    </>
  )
}

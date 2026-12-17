import { useState } from 'react'
import { Box, Button, Drawer, IconButton, ListItemButton, TextField } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import type { Team } from '../../services/teamsService'

const normalize = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')

export const MobileTeamPicker = ({ teams, onSelect }: {
  teams: Team[]
  onSelect: (id: string) => void
}) => {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const search = normalize(query.trim())
  const matches = teams.filter(team => normalize(team.name).includes(search))

  return (
    <>
      <Button
        className="login-action"
        aria-haspopup="dialog"
        onClick={() => { setQuery(''); setOpen(true) }}
        sx={{ pl: 7, pr: 2, justifyContent: 'space-between' }}
      >
        Choisir une équipe <ExpandMoreIcon className="login-chevron" />
      </Button>
      <Drawer
        anchor="bottom"
        open={open}
        onClose={() => setOpen(false)}
        slotProps={{
          paper: {
            className: 'login-drawer',
            role: 'dialog', 'aria-modal': true, 'aria-labelledby': 'team-picker-title',
            sx: {
              borderRadius: '24px 24px 0 0', p: 2.5, pb: 'max(16px, env(safe-area-inset-bottom))',
              height: 'min(82dvh, 640px)',
            },
          },
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Box component="h2" id="team-picker-title" sx={{ fontSize: 22, m: 0 }}>Choisir une équipe</Box>
          <IconButton aria-label="Fermer" onClick={() => setOpen(false)}><CloseIcon /></IconButton>
        </Box>
        <TextField
          type="search"
          placeholder="Rechercher une équipe"
          value={query}
          onChange={event => setQuery(event.target.value)}
          slotProps={{ htmlInput: { 'aria-label': 'Rechercher une équipe' }, input: { sx: { borderRadius: 3, fontFamily: 'inherit' } } }}
        />
        <Box sx={{ overflowY: 'auto', mt: 1, minHeight: 60 }}>
          {matches.map(team => (
            <ListItemButton
              key={team.id}
              component="button"
              aria-label={team.checkedIn ? team.name : team.name + ', enregistrement requis'}
              onClick={() => { setOpen(false); onSelect(team.id) }}
              sx={{
                width: '100%', minHeight: 56, px: 0.5, gap: 1, borderBottom: '1px solid #eee',
                justifyContent: 'space-between', fontSize: 16, fontWeight: 700, overflowWrap: 'anywhere',
                color: team.checkedIn ? 'text.primary' : 'text.secondary',
              }}
            >
              {team.name}
              {team.checkedIn ? <ChevronRightIcon /> : <LockOutlinedIcon fontSize="small" />}
            </ListItemButton>
          ))}
          {!matches.length && <p role="status">Aucune équipe trouvée.</p>}
        </Box>
      </Drawer>
    </>
  )
}

import { Box, Paper, Typography } from '@mui/material'
import type { CourtSchedule } from '../../services/courtSchedule'
import { adminCourtLayout } from './adminCourtLayout'
import { AdminCourtRow } from './AdminCourtRow'

export const AdminCourtList = ({ schedules }: { schedules: CourtSchedule[] }) => (
  <Paper variant="outlined" sx={{ borderRadius: 3.5, overflow: 'hidden' }}>
    <Box sx={{ ...adminCourtLayout, display: { xs: 'none', md: 'grid' }, bgcolor: 'action.hover', color: 'text.secondary' }}>
      {['Terrain', 'État', 'En cours', 'À suivre', 'Terminés'].map(label => (
        <Typography key={label} variant="caption" fontWeight={700} align={label === 'Terminés' ? 'center' : 'left'}>
          {label}
        </Typography>
      ))}
    </Box>
    <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
      {schedules.map(schedule => <AdminCourtRow key={schedule.court} schedule={schedule} />)}
    </Box>
  </Paper>
)

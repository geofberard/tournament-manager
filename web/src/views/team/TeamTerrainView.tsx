import { Box, Stack, Typography } from '@mui/material'
import { CourtMap } from '../../components/shared/CourtMap'

export const TeamTerrainView = () => (
  <Stack gap={2} sx={{ '--map-offset': { xs: '260px', md: '220px' } }}>
    <Box>
      <Typography variant="h1" sx={{ fontSize: { xs: 24, sm: 30 }, fontWeight: 800, letterSpacing: '-0.03em' }}>
        Plan des terrains
      </Typography>
      <Typography variant="body2" color="text.secondary">Gymnase Charles Mildé</Typography>
    </Box>
    <CourtMap />
  </Stack>
)

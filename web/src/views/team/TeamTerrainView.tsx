import { Stack } from '@mui/material'
import MapOutlinedIcon from '@mui/icons-material/MapOutlined'
import { PageTitle } from '../../components/shared/PageTitle'
import { CourtMap } from '../../components/shared/CourtMap'
import './TeamMedia.css'

export const TeamTerrainView = () => (
  <Stack gap={2} sx={{ '--map-offset': { xs: '260px', md: '220px' } }}>
    <PageTitle title="Plan des terrains" subtitle="Gymnase Charles Mildé" icon={<MapOutlinedIcon />} />
    <CourtMap className="team-media-frame" />
  </Stack>
)

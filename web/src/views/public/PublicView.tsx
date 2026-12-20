import { useEffect, useState } from 'react'
import { Alert, Box, Button, Stack, Typography } from '@mui/material'
import StadiumIcon from '@mui/icons-material/Stadium'
import EventNoteIcon from '@mui/icons-material/EventNote'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import InstagramIcon from '@mui/icons-material/Instagram'
import QrCode2Icon from '@mui/icons-material/QrCode2'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { SWRConfig } from 'swr'
import scufLogo from '../../assets/scuf-logo.svg'
import { usePhases } from '../../hooks/usePhases'
import { FloatingNavigation } from '../../components/shared/FloatingNavigation'
import { TeamCheckInBanner } from '../../components/public/TeamCheckInBanner'
import { InstagramQrDialog } from '../../components/public/InstagramQrDialog'
import { TournamentQrDialog } from '../../components/public/TournamentQrDialog'
import { useKioskMode, usePublicLayout } from '../../hooks/usePublicLayout'
import { PUBLIC_REFRESH_INTERVAL } from '../../services/courtSchedule'
import { PUBLIC_GAMES_PATH, PUBLIC_HOME_PATH, PUBLIC_INFO_PATH, PUBLIC_RANKINGS_PATH } from '../../app/routes'

const KIOSK_IDLE_TIMEOUT = 60_000

const publicTabs = [
  { label: 'Terrains', path: PUBLIC_HOME_PATH, icon: StadiumIcon },
  { label: 'Matchs', path: PUBLIC_GAMES_PATH, icon: EventNoteIcon },
  { label: 'Classements', path: PUBLIC_RANKINGS_PATH, icon: EmojiEventsIcon },
  { label: 'Infos', path: PUBLIC_INFO_PATH, icon: InfoOutlinedIcon },
]

const getCurrentTabPath = (pathname: string) =>
  publicTabs.find((tab) => tab.path !== PUBLIC_HOME_PATH && pathname.startsWith(tab.path))?.path ?? PUBLIC_HOME_PATH

const PublicContent = () => {
  const { phases, isLoading, errorMessage } = usePhases()
  const isTournamentMissing = !isLoading && !errorMessage && phases.length === 0

  if (isTournamentMissing) {
    return <Alert severity="info" variant="outlined">Aucun tournoi n'est configuré pour le moment.</Alert>
  }

  return <Outlet />
}

export const PublicView = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const isKioskMode = useKioskMode()
  const { isLargeScreen } = usePublicLayout()
  const [activeQr, setActiveQr] = useState<'instagram' | 'tournament' | null>(null)
  const closeQr = () => setActiveQr(null)
  const [lastInteraction, setLastInteraction] = useState(0)
  const currentTabPath = getCurrentTabPath(location.pathname)
  const isPublicHome = location.pathname === PUBLIC_HOME_PATH
  const registerInteraction = () => setLastInteraction(Date.now())

  useEffect(() => {
    if (!isKioskMode || isPublicHome) return undefined

    const timeout = window.setTimeout(() => navigate(PUBLIC_HOME_PATH), KIOSK_IDLE_TIMEOUT)
    return () => window.clearTimeout(timeout)
  }, [isKioskMode, isPublicHome, location.pathname, lastInteraction, navigate])

  return (
    <SWRConfig value={{ refreshInterval: PUBLIC_REFRESH_INTERVAL }}>
      <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }} onPointerDown={registerInteraction} onKeyDown={registerInteraction}>
        <Box
          component="header"
          sx={{ position: 'sticky', top: 0, zIndex: 10, bgcolor: 'primary.dark', color: 'primary.contrastText' }}
        >
          <Stack
            direction="row"
            alignItems="center"
            gap={{ xs: 1.5, md: 2 }}
            sx={{
              maxWidth: 1600,
              mx: 'auto',
              px: { xs: 2, md: 3 },
              pt: 'calc(12px + env(safe-area-inset-top))',
              pb: 1.5,
            }}
          >
            <Box component="img" src={scufLogo} alt="SCUF" sx={{ height: { xs: 36, md: 44 } }} />
            <Typography fontWeight={700} sx={{ flex: 1, typography: { xs: 'h6', md: 'h5' } }}>
              Suivi du tournoi
            </Typography>
            <Button
              variant="outlined"
              color="inherit"
              aria-haspopup="dialog"
              aria-label="Afficher le QR code Instagram"
              onClick={() => setActiveQr('instagram')}
              sx={{ minWidth: 44, minHeight: 44, flexShrink: 0, gap: 1, textTransform: 'none' }}
            >
              <InstagramIcon />
              <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>Instagram</Box>
            </Button>
            <Button
              variant="outlined"
              color="inherit"
              aria-haspopup="dialog"
              aria-label="Suivez le tournoi sur votre téléphone"
              onClick={() => setActiveQr('tournament')}
              sx={{ minWidth: 44, minHeight: 44, flexShrink: 0, gap: 1, textTransform: 'none' }}
            >
              <QrCode2Icon />
              <Box component="span">
                Suivez
                <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}> le tournoi sur votre téléphone</Box>
              </Box>
            </Button>
          </Stack>
        </Box>

        <Box
          component="main"
          sx={{
            maxWidth: 1600,
            mx: 'auto',
            px: { xs: 2, md: 3 },
            pt: { xs: 2, md: 3 },
            pb: { xs: 'calc(104px + env(safe-area-inset-bottom))', md: 'calc(120px + env(safe-area-inset-bottom))' },
          }}
        >
          {isLargeScreen && <TeamCheckInBanner />}
          <PublicContent />
        </Box>

        <InstagramQrDialog open={activeQr === 'instagram'} onClose={closeQr} isKioskMode={isKioskMode} />
        <TournamentQrDialog open={activeQr === 'tournament'} onClose={closeQr} />

        <FloatingNavigation
          label="Sections du tournoi"
          pages={publicTabs}
          currentPath={currentTabPath}
          onNavigate={navigate}
        />
      </Box>
    </SWRConfig>
  )
}

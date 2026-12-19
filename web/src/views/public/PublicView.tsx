import { useEffect, useState } from 'react'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, Link, Stack, Typography } from '@mui/material'
import StadiumIcon from '@mui/icons-material/Stadium'
import EventNoteIcon from '@mui/icons-material/EventNote'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import InstagramIcon from '@mui/icons-material/Instagram'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { SWRConfig } from 'swr'
import scufLogo from '../../assets/scuf-logo.svg'
import qrCodeImage from '../../assets/qrcode.png'
import instagramQrCode from '../../assets/instagram-qrcode.jpg'
import { INSTAGRAM_HANDLE, INSTAGRAM_PROFILE_URL } from '../../app/instagram'
import { usePhases } from '../../hooks/usePhases'
import { FloatingNavigation } from '../../components/shared/FloatingNavigation'
import { TeamCheckInBanner } from '../../components/public/TeamCheckInBanner'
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
  const [isInstagramOpen, setIsInstagramOpen] = useState(false)
  const [lastInteraction, setLastInteraction] = useState(0)
  const currentTabPath = getCurrentTabPath(location.pathname)
  const isPublicHome = location.pathname === PUBLIC_HOME_PATH
  const registerInteraction = () => setLastInteraction(Date.now())

  useEffect(() => {
    if (!isKioskMode || (isPublicHome && !isInstagramOpen)) return undefined

    const timeout = window.setTimeout(() => {
      setIsInstagramOpen(false)
      if (!isPublicHome) navigate(PUBLIC_HOME_PATH)
    }, KIOSK_IDLE_TIMEOUT)

    return () => window.clearTimeout(timeout)
  }, [isKioskMode, isPublicHome, isInstagramOpen, location.pathname, lastInteraction, navigate])

  return (
    <SWRConfig value={{ refreshInterval: PUBLIC_REFRESH_INTERVAL }}>
      <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }} onPointerDown={registerInteraction}>
        <Box
          component="header"
          sx={{ position: 'sticky', top: 0, zIndex: 10, bgcolor: 'primary.main', color: 'primary.contrastText' }}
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
              onClick={() => setIsInstagramOpen(true)}
              sx={{ minWidth: 44, minHeight: 44, flexShrink: 0, gap: 1, textTransform: 'none' }}
            >
              <InstagramIcon />
              <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>Instagram</Box>
            </Button>
            <Stack direction="row" alignItems="center" gap={2} sx={{ display: { xs: 'none', md: 'flex' } }}>
              <Box sx={{ textAlign: 'right' }}>
                <Typography fontWeight={700}>Suivez le tournoi sur votre téléphone</Typography>
                <Typography variant="body2" sx={{ opacity: 0.8 }}>Scannez le QR code</Typography>
              </Box>
              <Box
                component="img"
                src={qrCodeImage}
                alt="QR Code du tournoi"
                sx={{ height: 72, width: 72, bgcolor: 'common.white', borderRadius: 1, p: 0.5 }}
              />
            </Stack>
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

        <Dialog
          open={isInstagramOpen}
          onClose={() => setIsInstagramOpen(false)}
          aria-labelledby="public-instagram-title"
          aria-describedby="public-instagram-description"
          fullWidth
          maxWidth="xs"
        >
          <DialogTitle id="public-instagram-title" sx={{ textAlign: 'center' }}>
            Suivez le SCUF Volley sur Instagram
          </DialogTitle>
          <DialogContent sx={{ textAlign: 'center' }}>
            <DialogContentText id="public-instagram-description">
              Scannez le QR code avec votre téléphone.
            </DialogContentText>
            <Box
              component="img"
              src={instagramQrCode}
              alt="QR code Instagram du SCUF Volley"
              width={480}
              height={480}
              sx={{ display: 'block', width: 'min(100%, 380px, max(180px, calc(100dvh - 280px)))', height: 'auto', mx: 'auto', my: 1 }}
            />
            {isKioskMode ? (
              <Typography fontWeight={700}>{INSTAGRAM_HANDLE}</Typography>
            ) : (
              <Link href={INSTAGRAM_PROFILE_URL} target="_blank" rel="noopener noreferrer" fontWeight={700}>
                {INSTAGRAM_HANDLE}
              </Link>
            )}
          </DialogContent>
          <DialogActions sx={{ justifyContent: 'center' }}>
            <Button onClick={() => setIsInstagramOpen(false)} sx={{ minHeight: 44 }}>Fermer</Button>
          </DialogActions>
        </Dialog>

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

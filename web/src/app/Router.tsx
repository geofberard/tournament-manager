import { useState } from 'react'
import { Box, Button, CircularProgress, IconButton, Stack, Tooltip } from '@mui/material'
import AddAPhotoOutlinedIcon from '@mui/icons-material/AddAPhotoOutlined'
import InstagramIcon from '@mui/icons-material/Instagram'
import LogoutIcon from '@mui/icons-material/Logout'
import { BrowserRouter, matchPath, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import scufLogo from '../assets/scuf-logo.svg'
import { AppShell } from '../components/shared/AppShell'
import { INSTAGRAM_PROFILE_URL } from './instagram'
import {
  adminRoutes,
  ADMIN_GAMES_PATH,
  ADMIN_HOME_PATH,
  ADMIN_LOGIN_PATH,
  ADMIN_REFEREE_GAME_PATH,
  PUBLIC_HOME_PATH,
  TEAM_GAMES_PATH,
  TEAM_HOME_PATH,
  TEAM_LOGIN_PATH,
  teamRoutes,
} from './routes'
import { TeamSelectionView } from '../views/team/TeamSelectionView'
import { useTeamLogin } from '../hooks/useTeamLogin'
import { useAdminSession } from '../hooks/useAdminSession'
import { PublicView } from '../views/public/PublicView'
import { PublicCourtsView } from '../views/public/PublicCourtsView'
import { PublicCourtView } from '../views/public/PublicCourtView'
import { PublicGamesView } from '../views/public/PublicGamesView'
import { PublicRankingsView } from '../views/public/PublicRankingsView'
import { PublicInfoView } from '../views/public/PublicInfoView'
import { AdminGamesView } from '../views/admin/AdminGamesView'
import { AdminLoginView } from '../views/admin/AdminLoginView'
import { AdminPhasesView } from '../views/admin/AdminPhasesView'
import { AdminPhotosView } from '../views/admin/AdminPhotosView'
import { AdminTeamsView } from '../views/admin/AdminTeamsView'
import { AdminTerrainsView } from '../views/admin/AdminTerrainsView'
import { AdminRankingsView } from '../views/admin/AdminRankingsView'
import { TeamGamesView } from '../views/team/TeamGamesView'
import { TeamPhotoDialog } from '../components/team/TeamPhotoDialog'
import { TeamHomeView } from '../views/team/TeamHomeView'
import { TeamResultsView } from '../views/team/TeamResultsView'
import { RefereeGameView } from '../views/shared/RefereeGameView'
import { TeamTerrainView } from '../views/team/TeamTerrainView'
import { TeamBuvetteView } from '../views/team/TeamBuvetteView'

type TeamProtectedLayoutProps = {
  currentTeam: NonNullable<ReturnType<typeof useTeamLogin>['currentTeam']>
  onChangeTeam: () => void
}

const TeamProtectedLayout = ({ currentTeam, onChangeTeam }: TeamProtectedLayoutProps) => {
  const location = useLocation()
  const navigate = useNavigate()
  const [photosOpen, setPhotosOpen] = useState(false)
  const openPhotos = () => setPhotosOpen(true)
  const isTeamHome = matchPath(TEAM_HOME_PATH, location.pathname) !== null

  const handleNavigate = (path: string) => navigate(path)

  return (
    <AppShell
      title="Espace équipe"
      backgroundColor={isTeamHome ? '#f4f0e5' : '#f8f7f3'}
      subtitle={currentTeam.name}
      pages={teamRoutes}
      currentPath={location.pathname}
      onNavigate={handleNavigate}
      actionIcon={<LogoutIcon />}
      actionLabel="Changer d'équipe"
      headerAction={
        <>
          <Tooltip title="Photos d’équipe" arrow>
            <IconButton
              aria-label="Photos d’équipe"
              aria-haspopup="dialog"
              onClick={openPhotos}
              color="inherit"
              sx={{ width: 44, height: 44 }}
            >
              <AddAPhotoOutlinedIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Suivre le SCUF Volley sur Instagram" arrow>
            <Button
              href={INSTAGRAM_PROFILE_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Suivre le SCUF Volley sur Instagram (nouvel onglet)"
              color="inherit"
              sx={{ minWidth: 44, minHeight: 44, gap: 1, textTransform: 'none' }}
            >
              <InstagramIcon />
              <Box component="span" sx={{ display: { xs: 'none', lg: 'inline' } }}>Instagram</Box>
            </Button>
          </Tooltip>
        </>
      }
      onActionClick={onChangeTeam}
      logoSrc={scufLogo}
      logoAlt="SCUF"
      logoLink={{ to: TEAM_HOME_PATH, label: 'SCUF – Accueil de l’espace équipe' }}
    >
      <Outlet context={openPhotos} />
      {photosOpen && (
        <TeamPhotoDialog key={currentTeam.id} teamId={currentTeam.id} onClose={() => setPhotosOpen(false)} />
      )}
    </AppShell>
  )
}

type AdminProtectedLayoutProps = {
  onLogout: () => Promise<void>
  username: string | null
}

const AdminProtectedLayout = ({ onLogout, username }: AdminProtectedLayoutProps) => {
  const location = useLocation()
  const navigate = useNavigate()

  const handleNavigate = (path: string) => navigate(path)

  return (
    <AppShell
      title="Zone admin"
      subtitle={username ?? undefined}
      actionIcon={<LogoutIcon />}
      pages={adminRoutes}
      currentPath={matchPath(ADMIN_REFEREE_GAME_PATH, location.pathname) ? ADMIN_GAMES_PATH : location.pathname}
      onNavigate={handleNavigate}
      actionLabel="Se déconnecter"
      onActionClick={() => {
        void onLogout()
      }}
      logoSrc={scufLogo}
      logoAlt="SCUF"
    >
      <Outlet />
    </AppShell>
  )
}

type AppRoutesProps = {
  adminSession: ReturnType<typeof useAdminSession>
  teamSession: ReturnType<typeof useTeamLogin>
}

const AppRoutes = ({ adminSession, teamSession }: AppRoutesProps) => {
  const { currentTeam, handleTeamChange, clearTeamSelection } = teamSession
  const { isAuthenticated, isLoading, login, logout, username } = adminSession
  const navigate = useNavigate()

  const adminLoadingFallback = (
    <Stack alignItems="center" justifyContent="center" sx={{ minHeight: '50vh' }}>
      <CircularProgress />
    </Stack>
  )

  const handleTeamLogout = () => {
    clearTeamSelection()
    navigate(TEAM_LOGIN_PATH, { replace: true })
  }

  const handleAdminLogout = async () => {
    try {
      await logout()
    } finally {
      navigate(ADMIN_LOGIN_PATH, { replace: true })
    }
  }

  const handleAdminLogin = async (loginUsername: string, password: string) => {
    await login({ username: loginUsername, password })
    navigate(ADMIN_GAMES_PATH, { replace: true })
  }

  return (
    <Routes>
      <Route path="/" element={<Navigate to={PUBLIC_HOME_PATH} replace />} />
      <Route path={PUBLIC_HOME_PATH} element={<PublicView />}>
        <Route index element={<PublicCourtsView />} />
        <Route path="terrains/:court" element={<PublicCourtView />} />
        <Route path="matchs" element={<PublicGamesView />} />
        <Route path="classements" element={<PublicRankingsView />} />
        <Route path="infos" element={<PublicInfoView />} />
      </Route>

      <Route
        path={TEAM_LOGIN_PATH}
        element={
          currentTeam ? (
            <Navigate to={TEAM_HOME_PATH} replace />
          ) : (
            <TeamSelectionView onTeamChange={handleTeamChange} />
          )
        }
      />
      <Route
        path={TEAM_HOME_PATH}
        element={
          currentTeam ? (
            <TeamProtectedLayout currentTeam={currentTeam} onChangeTeam={handleTeamLogout} />
          ) : (
            <Navigate to={TEAM_LOGIN_PATH} replace />
          )
        }
      >
        <Route index element={<TeamHomeView currentTeam={currentTeam ?? undefined!} />} />
        <Route path="results" element={<TeamResultsView currentTeam={currentTeam ?? undefined!} />} />
        <Route path="games" element={<TeamGamesView currentTeam={currentTeam ?? undefined!} />} />
        <Route path="terrains" element={<TeamTerrainView />} />
        <Route path="food" element={<TeamBuvetteView />} />
        <Route
          path="referee/game/:id"
          element={<RefereeGameView returnPath={TEAM_GAMES_PATH} />}
        />
      </Route>

      <Route
        path={ADMIN_LOGIN_PATH}
        element={
          isLoading ? (
            adminLoadingFallback
          ) : isAuthenticated ? (
            <Navigate to={ADMIN_GAMES_PATH} replace />
          ) : (
            <AdminLoginView onLogin={handleAdminLogin} />
          )
        }
      />
      <Route
        path={ADMIN_HOME_PATH}
        element={
          isLoading ? (
            adminLoadingFallback
          ) : isAuthenticated ? (
            <AdminProtectedLayout onLogout={handleAdminLogout} username={username} />
          ) : (
            <Navigate to={ADMIN_LOGIN_PATH} replace />
          )
        }
      >
        <Route index element={<Navigate to={ADMIN_GAMES_PATH} replace />} />
        <Route path="games" element={<AdminGamesView />} />
        <Route path="referee" element={<Navigate to={ADMIN_GAMES_PATH} replace />} />
        <Route path={ADMIN_REFEREE_GAME_PATH} element={<RefereeGameView returnPath={ADMIN_GAMES_PATH} />} />
        <Route path="phases" element={<AdminPhasesView />} />
        <Route path="teams" element={<AdminTeamsView />} />
        <Route path="courts" element={<AdminTerrainsView />} />
        <Route path="results" element={<AdminRankingsView />} />
        <Route path="photos" element={<AdminPhotosView />} />
      </Route>

      <Route path="*" element={<Navigate to={PUBLIC_HOME_PATH} replace />} />
    </Routes>
  )
}

export const Router = () => {
  const teamSession = useTeamLogin()
  const adminSession = useAdminSession()

  return (
    <BrowserRouter>
      <AppRoutes adminSession={adminSession} teamSession={teamSession} />
    </BrowserRouter>
  )
}

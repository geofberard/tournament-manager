import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined'
import LocalCafeOutlinedIcon from '@mui/icons-material/LocalCafeOutlined'
import MapOutlinedIcon from '@mui/icons-material/MapOutlined'
import PhotoLibraryOutlinedIcon from '@mui/icons-material/PhotoLibraryOutlined'
import SportsVolleyballIcon from '@mui/icons-material/SportsVolleyball'
import StadiumOutlinedIcon from '@mui/icons-material/StadiumOutlined'
import type { SvgIconComponent } from '@mui/icons-material'

export const PUBLIC_HOME_PATH = '/public'
export const PUBLIC_GAMES_PATH = '/public/matchs'
export const PUBLIC_RANKINGS_PATH = '/public/classements'
export const PUBLIC_INFO_PATH = '/public/infos'
export const PUBLIC_COURT_PATH = '/public/terrains/:court'

export const getPublicCourtPath = (court: string) =>
  PUBLIC_COURT_PATH.replace(':court', encodeURIComponent(court))

export const TEAM_HOME_PATH = '/team'
export const TEAM_RESULTS_PATH = '/team/results'
export const TEAM_GAMES_PATH = '/team/games'
export const TEAM_TERRAINS_PATH = '/team/terrains'
export const TEAM_BUVETTE_PATH = '/team/food'
export const TEAM_LOGIN_PATH = '/team/login'
export const TEAM_REFEREE_GAME_PATH = '/team/referee/game/:id'

export const ADMIN_HOME_PATH = '/admin'
export const ADMIN_GAMES_PATH = '/admin/games'
export const ADMIN_LOGIN_PATH = '/admin/login'
export const ADMIN_PHASES_PATH = '/admin/phases'
export const ADMIN_TEAMS_PATH = '/admin/teams'
export const ADMIN_COURTS_PATH = '/admin/courts'
export const ADMIN_RESULTS_PATH = '/admin/results'
export const ADMIN_PHOTOS_PATH = '/admin/photos'
export const ADMIN_REFEREE_GAME_PATH = '/admin/referee/game/:id'

export type AppRoute = {
  icon?: SvgIconComponent
  label: string
  path: string
}

export const teamRoutes: AppRoute[] = [
  {
    label: 'Matchs',
    path: TEAM_GAMES_PATH,
    icon: SportsVolleyballIcon,
  },
  {
    label: 'Résultats',
    path: TEAM_RESULTS_PATH,
    icon: EmojiEventsIcon,
  },
  {
    label: 'Plan',
    path: TEAM_TERRAINS_PATH,
    icon: MapOutlinedIcon,
  },
  {
    label: 'Buvette',
    path: TEAM_BUVETTE_PATH,
    icon: LocalCafeOutlinedIcon,
  },
]

export const adminRoutes: AppRoute[] = [
  {
    label: 'Phases',
    path: ADMIN_PHASES_PATH,
    icon: AccountTreeOutlinedIcon,
  },
  {
    label: 'Équipes',
    path: ADMIN_TEAMS_PATH,
    icon: GroupsOutlinedIcon,
  },
  {
    label: 'Matchs',
    path: ADMIN_GAMES_PATH,
    icon: SportsVolleyballIcon,
  },
  {
    label: 'Terrains',
    path: ADMIN_COURTS_PATH,
    icon: StadiumOutlinedIcon,
  },
  {
    label: 'Classement',
    path: ADMIN_RESULTS_PATH,
    icon: EmojiEventsIcon,
  },
  {
    label: 'Photos',
    path: ADMIN_PHOTOS_PATH,
    icon: PhotoLibraryOutlinedIcon,
  },
]

import '@fontsource/anton/latin-400.css'
import './TeamHomeView.css'
import { useEffect, useState } from 'react'
import { ButtonBase } from '@mui/material'
import AddAPhotoOutlinedIcon from '@mui/icons-material/AddAPhotoOutlined'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined'
import LocalCafeOutlinedIcon from '@mui/icons-material/LocalCafeOutlined'
import MapOutlinedIcon from '@mui/icons-material/MapOutlined'
import type { SvgIconComponent } from '@mui/icons-material'
import { Link as RouterLink, useOutletContext } from 'react-router-dom'
import {
  TEAM_BUVETTE_PATH,
  TEAM_GAMES_PATH,
  TEAM_REFEREE_GAME_PATH,
  TEAM_RESULTS_PATH,
  TEAM_TERRAINS_PATH,
} from '../../app/routes'
import christmasTree from '../../assets/team-christmas-tree.png'
import { useGames } from '../../hooks/useGames'
import { getGameContestants } from '../../services/gameContestants'
import { formatGameTime, getGameTeams } from '../../services/courtSchedule'
import { getDisplayedGameStatus } from '../../services/gameStatus'
import type { Game } from '../../services/gamesService'
import type { Team } from '../../services/teamsService'

type TeamHomeViewProps = {
  currentTeam: Team
}

const scheduleRefreshInterval = 10_000

const getTeamAppointment = (games: Game[], teamId: string, now: Date) => {
  const relevantGames = games.flatMap((game) => {
    const isReferee = game.referee?.id === teamId
    const teams = getGameTeams(game)
    if (!isReferee && !teams.some((team) => team.id === teamId)) return []

    return [{ game, isReferee, teams: getGameContestants(game), status: getDisplayedGameStatus(game, games, now) }]
  })

  return relevantGames.find(({ isReferee, status }) => isReferee && status === 'in_progress')
    ?? relevantGames.find(({ status }) => status === 'in_progress')
    ?? relevantGames.find(({ status }) => status === 'scheduled')
}

type HomeShortcutProps = {
  to: string
  label: string
  detail: string
  icon: SvgIconComponent
  variant: 'buvette' | 'plan' | 'results'
}

const HomeShortcut = ({ to, label, detail, icon: Icon, variant }: HomeShortcutProps) => (
  <ButtonBase
    component={RouterLink}
    to={to}
    aria-label={label}
    className={`team-home__shortcut team-home__shortcut--${variant}`}
  >
    <Icon className="team-home__shortcut-icon" />
    <span className="team-home__shortcut-copy">
      <strong>{label}</strong>
      <span>{detail}</span>
    </span>
    <ArrowForwardIcon className="team-home__arrow" />
  </ButtonBase>
)

export const TeamHomeView = ({ currentTeam }: TeamHomeViewProps) => {
  const openPhotos = useOutletContext<(() => void) | null>()
  const { games, errorMessage, isLoading } = useGames({ refreshInterval: scheduleRefreshInterval })
  // A match can start at its scheduled time without a change to the API response.
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), scheduleRefreshInterval)
    return () => window.clearInterval(interval)
  }, [])

  const appointment = errorMessage || isLoading ? undefined : getTeamAppointment(games, currentTeam.id, now)
  const isLive = appointment?.status === 'in_progress'
  const canOpenArbitrage = appointment?.isReferee && isLive
  const time = appointment && formatGameTime(appointment.game)?.replace(':', ' h ')
  const location = appointment && [time, appointment.game.court].filter(Boolean).join(' · ')
  const contestants = appointment?.teams.map(({ name }) => name) ?? []
  if (contestants.length === 1) contestants.push('Équipe à confirmer')
  const scheduleMessage = errorMessage
    ? 'Le planning est indisponible pour le moment.'
    : isLoading ? 'Chargement du planning…' : 'Aucun match à jouer ou à arbitrer pour le moment.'

  return (
    <div className="team-home">
      <header className="team-home__hero">
        <img src={christmasTree} className="team-home__poster" alt="" />
        <p className="team-home__tournament">Tournoi SCUF Volley</p>
        <h1>À vous<br /> de jouer.</h1>
        <p className="team-home__team">{currentTeam.name}</p>
        {openPhotos && (
          <ButtonBase className="team-home__photo-action" onClick={openPhotos} aria-haspopup="dialog">
            <AddAPhotoOutlinedIcon fontSize="small" />
            Photos d’équipe
          </ButtonBase>
        )}
      </header>

      <section className="team-home__appointment" aria-labelledby="team-appointment-title">
        <div aria-live="polite">
          <div className="team-home__appointment-heading">
            <h2 id="team-appointment-title">
              {appointment ? (appointment.isReferee ? 'Vous arbitrez' : 'Vous jouez') : 'Vos matchs'}
            </h2>
            {appointment && (
              <span className={isLive ? 'team-home__status team-home__status--live' : 'team-home__status'}>
                {isLive ? 'En cours' : 'À venir'}
              </span>
            )}
          </div>
          {appointment ? (
            <>
              {location && <p className="team-home__location">{location}</p>}
              <p>{contestants.join(' – ') || 'Équipes à confirmer'}</p>
            </>
          ) : <p>{scheduleMessage}</p>}
        </div>
        <div className="team-home__appointment-actions">
          <ButtonBase
            component={RouterLink}
            to={canOpenArbitrage
              ? TEAM_REFEREE_GAME_PATH.replace(':id', encodeURIComponent(appointment.game.id))
              : TEAM_GAMES_PATH}
            className={canOpenArbitrage ? 'team-home__action team-home__action--live' : 'team-home__action'}
          >
            {canOpenArbitrage ? 'Ouvrir l’arbitrage' : 'Voir mes matchs'}
            <ArrowForwardIcon className="team-home__arrow" />
          </ButtonBase>
        </div>
      </section>

      <div className="team-home__practical">
        <HomeShortcut
          to={TEAM_BUVETTE_PATH}
          label="Voir la carte de la buvette"
          detail="Boissons et restauration"
          icon={LocalCafeOutlinedIcon}
          variant="buvette"
        />
        <HomeShortcut
          to={TEAM_TERRAINS_PATH}
          label="Plan des terrains"
          detail="Gymnase Charles Mildé"
          icon={MapOutlinedIcon}
          variant="plan"
        />
      </div>

      <HomeShortcut
        to={TEAM_RESULTS_PATH}
        label="Résultats et classement"
        detail="Scores et classement de votre poule"
        icon={EmojiEventsOutlinedIcon}
        variant="results"
      />
    </div>
  )
}

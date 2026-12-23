import { getGameTeams } from '../../services/courtSchedule'
import { useEffect, useState, type ReactNode } from 'react'
import { Alert, Stack, Button, Paper } from '@mui/material'
import SaveIcon from '@mui/icons-material/Save'
import ScoreboardOutlinedIcon from '@mui/icons-material/ScoreboardOutlined'
import type { Game } from '../../services/apiClient'
import { CounterBox } from "./CounterBox"
import { FullscreenScoreboard } from "./FullscreenScoreboard"
import { usePersistedState } from "../../hooks/usePersistedState"
import { getGameContestants, hasPendingContestants } from '../../services/gameContestants'
import { upsertGameScore } from '../../services/gamesService'
import { useNavigate } from "react-router-dom"
import { useAlert } from '../../hooks/useAlert'

type GameCounterProps = {
  game: Game
  matchDetails: ReactNode
  renderHeader: (fullscreenAction: ReactNode) => ReactNode
  returnPath: string
}

const MAX_SCORE = 2_147_483_647

export const GameCounter = ({ game, matchDetails, renderHeader, returnPath }: GameCounterProps) => {
  const [scores, setScores] = usePersistedState<Record<string, number>>(
    `tournament-game-${game.id}-scores`, 
    game?.score?.pointsByTeam ?? {}
  )
  const [lastTeamPoint, setLastTeamPoint] = usePersistedState(
    `tournament-game-${game.id}-last-team-point`,
    null as string | null
  )
  const [switchSides, setSwitchSides] = usePersistedState(
    `tournament-game-${game.id}-switch-sides`,
    false as boolean
  )
  const [isFullscreenMode, setIsFullscreenMode] = useState(false)

  const handleEnterFullscreen = async () => {
    setIsFullscreenMode(true)
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      try {
        await document.documentElement.requestFullscreen()
      } catch {
        // Ignorer si l'API plein écran est refusée ou non supportée
      }
    }
  }

  useEffect(() => {
    if (!isFullscreenMode) return
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreenMode(false)
      }
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange)
  }, [isFullscreenMode])

  const handleExitFullscreen = async () => {
    setIsFullscreenMode(false)
    if (document.fullscreenElement && document.exitFullscreen) {
      try {
        await document.exitFullscreen()
      } catch {
        // Ignorer
      }
    }
  }

  const { showAlert } = useAlert();
  const contestants = getGameTeams(game)

  const setTeamScore = (teamId: string, score: number) => {
    setScores((current) => ({ ...current, [teamId]: Math.min(score, MAX_SCORE) }))
  }

  const updateScore = (teamId: string, delta: number) => {
    setScores((current) => ({
      ...current,
      [teamId]: Math.min(MAX_SCORE, Math.max(0, (current[teamId] ?? 0) + delta)),
    }))

    if (delta > 0) {
      setLastTeamPoint(teamId)
    }
  }

  const handleSwitchSides = () => {
    const nextSwitchSides = !switchSides
    setSwitchSides(nextSwitchSides)
  }

  const navigate = useNavigate()

  const handleSaveScores = async () => {
    try {
      const pointsByTeam = Object.fromEntries(contestants.map((team) => [team.id, scores[team.id] ?? 0]))
      await upsertGameScore(game.id, pointsByTeam)
      showAlert('Score enregistré avec succes', 'success');
      navigate(returnPath, {
        replace: true,
      })
    } catch (error) {
      console.error('Error saving game score:', error);
      showAlert('Une erreur est survenue lors de la sauvegarde du score.', 'error');
    }
  }

  if (hasPendingContestants(game)) {
    return (
      <>
        {renderHeader(null)}
        <Paper variant="outlined" sx={{ borderRadius: 3, overflow: 'hidden' }}>
          {matchDetails}
          <Alert severity="info">
            {getGameContestants(game).map((contestant) => contestant.name).join(' – ')}.
            Le score pourra être saisi lorsque les deux équipes seront connues.
          </Alert>
        </Paper>
      </>
    )
  }

  return (
    <>
      {isFullscreenMode ? (
        <FullscreenScoreboard
          contestants={contestants}
          switchSides={switchSides}
          scores={scores}
          lastTeamPoint={lastTeamPoint}
          onChangeScore={updateScore}
          onSwitchSides={handleSwitchSides}
          onClose={handleExitFullscreen}
        />
      ) : null}

      {renderHeader(
        <Button
          variant="outlined"
          startIcon={<ScoreboardOutlinedIcon sx={{ color: 'secondary.dark' }} />}
          title="Afficher le tableau des scores"
          onClick={handleEnterFullscreen}
          sx={{
            minHeight: 44,
            px: 1.25,
            borderRadius: 2.5,
            bgcolor: 'background.paper',
            textTransform: 'none',
            fontWeight: 700,
            whiteSpace: 'nowrap',
          }}
        >
          Plein écran
        </Button>,
      )}

      <Stack gap={{ xs: 1.25, sm: 1.5 }}>
        <Paper
          variant="outlined"
          sx={{ borderRadius: 3, overflow: 'hidden' }}
        >
          {matchDetails}
          <Stack component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
            {contestants.map((team) => (
              <CounterBox
                key={team.id}
                team={team}
                score={scores[team.id] ?? 0}
                highlight={lastTeamPoint === team.id}
                onChangeScore={updateScore}
                onSetScore={setTeamScore}
              />
            ))}
          </Stack>
        </Paper>

        <Button
          variant="contained"
          disableElevation
          startIcon={<SaveIcon color="secondary" />}
          onClick={handleSaveScores}
          sx={{ minHeight: 48, borderRadius: 999, textTransform: 'none', fontWeight: 800 }}
        >
          Valider le score
        </Button>
      </Stack>
    </>
  )
}

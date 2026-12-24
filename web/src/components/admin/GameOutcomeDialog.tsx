import { useState } from 'react'
import {
  Button, Typography, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel,
  MenuItem, Radio, RadioGroup, Stack, TextField,
} from '@mui/material'
import { GameOutcome, type GameContestantChoice } from '../../generated/api-client'
import { emptyGameFilters, filterGames, type GameFilters } from '../../hooks/useAdminGamesPreferences'
import { usePhaseTree } from '../../hooks/usePhaseTree'
import { getGameContestants } from '../../services/gameContestants'
import type { Game } from '../../services/gamesService'
import type { Team } from '../../services/teamsService'
import { AdminGamesFilters } from './AdminGamesFilters'

const dateFormatter = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' })

type GameOutcomeDialogProps = {
  teams: Team[]
  games: Game[]
  participant: number
  rule: GameContestantChoice['rule']
  onClose: () => void
  onConfirm: (rule: NonNullable<GameContestantChoice['rule']>) => void
}

export const GameOutcomeDialog = ({ games, teams, participant, rule, onClose, onConfirm }: GameOutcomeDialogProps) => {
  const [sourceGameId, setSourceGameId] = useState(rule?.sourceGameId ?? '')
  const [outcome, setOutcome] = useState<GameOutcome>(rule?.outcome ?? GameOutcome.Winner)

  const { phases } = usePhaseTree()
  const [filters, setFilters] = useState(emptyGameFilters)
  const filteredGames = filterGames(games, filters)
  const selectedGame = filteredGames.find((game) => game.id === sourceGameId)

  const changeFilters = (next: GameFilters) => {
    setFilters(next)
    if (selectedGame && !filterGames([selectedGame], next).length) setSourceGameId('')
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md" aria-labelledby="outcome-dialog-title">
      <DialogTitle id="outcome-dialog-title">Lier le participant {participant} à un autre match</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <AdminGamesFilters
            games={games} teams={teams} phases={phases} count={filteredGames.length}
            filters={filters} onChange={changeFilters} isMobile={false}
          />
          <TextField select label="Match source" value={selectedGame?.id ?? ''}
            disabled={!filteredGames.length}
            helperText={!filteredGames.length ? 'Aucun match ne correspond aux filtres sélectionnés.' : undefined}
            onChange={(event) => setSourceGameId(event.target.value)}>
            {filteredGames.map((game) => (
              <MenuItem key={game.id} value={game.id} sx={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }}>
                <Stack sx={{ minWidth: 0, py: 0.5 }}>
                  <Typography variant="body2" fontWeight={700}>
                    {getGameContestants(game).map((slot) => slot.name).join(' – ')}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
                    {(game.phasePath?.length ? game.phasePath : [game.phase]).map((phase) => phase.name).join(' › ')}
                    {' · '}{game.court || 'Terrain à définir'}
                    {' · '}{game.time ? dateFormatter.format(game.time) : 'Horaire à définir'}
                  </Typography>
                </Stack>
              </MenuItem>
            ))}
          </TextField>
          <RadioGroup row aria-label="Résultat du match source" value={outcome}
            onChange={(event) => setOutcome(event.target.value as GameOutcome)}>
            <FormControlLabel value={GameOutcome.Winner} control={<Radio />} label="Vainqueur" />
            <FormControlLabel value={GameOutcome.Loser} control={<Radio />} label="Perdant" />
          </RadioGroup>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Annuler</Button>
        <Button variant="contained" disabled={!selectedGame} onClick={() => onConfirm({ sourceGameId, outcome })}>
          Valider
        </Button>
      </DialogActions>
    </Dialog>
  )
}

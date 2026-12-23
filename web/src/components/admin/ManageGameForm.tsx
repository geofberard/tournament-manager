import type { ChangeEvent, FormEvent } from 'react'
import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Divider,
  FormControl,
  FormHelperText,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import type { SelectChangeEvent } from '@mui/material/Select'
import { fromDateTimeLocalValue, toDateTimeLocalValue } from '../../services/dateTimeLocal'
import { GameOutcome, type GameContestantChoice } from '../../generated/api-client'
import { formatGameOutcome, getGameContestants } from '../../services/gameContestants'
import type { Game, GamePayload } from '../../services/gamesService'
import type { Phase } from '../../services/phasesService'
import type { Team } from '../../services/teamsService'
import { PhaseSelect } from './PhaseSelect'

type ManageGameFormProps = {
  initialValue: GamePayload
  isUpdate: boolean
  onClose: () => void
  onSubmit: (gamePayload: GamePayload) => Promise<void>
  teams: Team[]
  sourceGames: Game[]
  titleLabel: string
}

const choiceKey = ({ teamId, rule }: GameContestantChoice) =>
  rule ? `${rule.outcome}:${rule.sourceGameId}` : teamId ? `team:${teamId}` : ''

export const ManageGameForm = ({
  initialValue,
  onClose,
  onSubmit,
  teams,
  sourceGames,
  titleLabel,
}: ManageGameFormProps) => {
  const [formValue, setFormValue] = useState<GamePayload>(() => ({
    ...initialValue,
    contestants: [initialValue.contestants[0] ?? {}, initialValue.contestants[1] ?? {}],
  }))
  const { contestants } = formValue
  const hasPending = contestants.some((contestant) => !contestant.teamId)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const options = [
    ...teams.map((team) => ({ choice: { teamId: team.id }, label: team.name })),
    ...Object.values(GameOutcome).flatMap((outcome) => sourceGames.map((game) => ({
      choice: { rule: { sourceGameId: game.id, outcome } },
      label: [
        formatGameOutcome(outcome, game.id),
        game.phase.name,
        getGameContestants(game).map((slot) => slot.name).join(' – '),
      ].join(' · '),
    }))),
  ]

  const handleTextChange =
    (field: keyof Pick<GamePayload, 'court'>) => (event: ChangeEvent<HTMLInputElement>) => {
      setFormValue((currentValue) => ({ ...currentValue, [field]: event.target.value }))
    }

  const handleSelectChange =
    (field: keyof Pick<GamePayload, 'refereeId'>) => (event: SelectChangeEvent) => {
      setFormValue((currentValue) => ({ ...currentValue, [field]: event.target.value }))
    }

  const handlePhaseChange = (phase?: Phase) => {
    setFormValue((currentValue) => ({ ...currentValue, phaseId: phase?.id ?? '' }))
  }

  const handleContestantChange = (index: number) => (event: SelectChangeEvent) => {
    const choice = options.find((option) => choiceKey(option.choice) === event.target.value)?.choice
    if (!choice) return
    setFormValue((current) => {
      const updated = [...current.contestants]
      const previousTeamId = updated[index].teamId
      updated[index] = choice
      const points = { ...current.pointsByTeam }
      if (previousTeamId && previousTeamId !== updated[index].teamId) delete points[previousTeamId]
      return {
        ...current,
        contestants: updated,
        pointsByTeam: Object.keys(points).length && updated.every((slot) => slot.teamId) ? points : null,
      }
    })
  }

  const handleScoreChange = (teamId: string) => (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value

    setFormValue((currentValue) => {
      const pointsByTeam = { ...(currentValue.pointsByTeam ?? {}) }

      if (value === '') {
        delete pointsByTeam[teamId]
      } else {
        pointsByTeam[teamId] = Number(value)
      }

      return {
        ...currentValue,
        pointsByTeam: Object.keys(pointsByTeam).length > 0 ? pointsByTeam : null,
      }
    })
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitError(null)

    if (contestants.some((slot) => !slot.teamId && !slot.rule)) {
      setSubmitError('Sélectionnez deux participants.')
      return
    }

    const scoreCount = Object.keys(formValue.pointsByTeam ?? {}).length

    if (scoreCount === 1) {
      setSubmitError('Renseignez le score des deux equipes ou laissez les deux scores vides.')
      return
    }

    if (
      formValue.pointsByTeam &&
      Object.values(formValue.pointsByTeam).some(
        (score) => !Number.isSafeInteger(score) || score < 0,
      )
    ) {
      setSubmitError('Les scores doivent etre des nombres entiers positifs ou nuls.')
      return
    }

    setIsSubmitting(true)

    try {
      await onSubmit({
        ...formValue,
        court: formValue.court.trim(),
        pointsByTeam: hasPending ? null : formValue.pointsByTeam,
        refereeId: formValue.refereeId || undefined,
      })
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'La sauvegarde du match a echoue.')
      setIsSubmitting(false)
    }
  }

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Stack spacing={1} sx={{ p: 3 }}>
        <Typography component="h2" fontWeight={800} variant="h5">
          {titleLabel}
        </Typography>
        <Typography color="text.secondary">Renseignez les informations d&apos;organisation du match.</Typography>
      </Stack>

      <Divider />

      <Stack spacing={2.5} sx={{ flex: 1, overflowY: 'auto', p: 3 }}>
        {submitError ? <Alert severity="error">{submitError}</Alert> : null}

        <PhaseSelect onChange={handlePhaseChange} required value={formValue.phaseId} />

        <TextField
          fullWidth
          label="Date et heure"
          onChange={(event) =>
            setFormValue((currentValue) => ({ ...currentValue, time: fromDateTimeLocalValue(event.target.value) }))
          }
          helperText="Laissez vide si l'horaire n'est pas encore defini."
          slotProps={{ inputLabel: { shrink: true } }}
          type="datetime-local"
          value={toDateTimeLocalValue(formValue.time)}
        />

        <TextField
          fullWidth
          label="Terrain"
          onChange={handleTextChange('court')}
          required
          value={formValue.court}
        />

        <Stack spacing={1.5}>
          <Stack spacing={0.5}>
            <Typography fontWeight={700}>Participants et score</Typography>
            <Typography color="text.secondary" variant="body2">
              {hasPending
                ? 'Le score pourra être saisi lorsque les deux équipes seront connues.'
                : 'Le score est facultatif, mais doit être renseigné pour les deux équipes.'}
            </Typography>
          </Stack>

          {contestants.map((contestant, index) => {
            const { teamId, rule } = contestant
            const score = teamId && !hasPending ? formValue.pointsByTeam?.[teamId] : undefined

            return (
              <Box
                key={index}
                sx={{
                  alignItems: 'start',
                  display: 'grid',
                  gap: 1.5,
                  gridTemplateColumns: { xs: '1fr', sm: 'minmax(0, 1fr) 130px' },
                }}
              >
                <FormControl fullWidth required>
                  <InputLabel id={`game-contestant-${index}-label`}>Participant {index + 1}</InputLabel>
                  <Select
                    label={`Participant ${index + 1}`}
                    labelId={`game-contestant-${index}-label`}
                    onChange={handleContestantChange(index)}
                    value={choiceKey(contestant)}
                    renderValue={teamId && rule ? () => teams.find((team) => team.id === teamId)?.name : undefined}
                  >
                    {options.map(({ choice, label }) => (
                      <MenuItem key={choiceKey(choice)} value={choiceKey(choice)} sx={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }}>
                        {label}
                      </MenuItem>
                    ))}
                  </Select>
                  {teamId && rule && (
                    <FormHelperText sx={{ overflowWrap: 'anywhere' }}>
                      {formatGameOutcome(rule.outcome, rule.sourceGameId)}
                    </FormHelperText>
                  )}
                </FormControl>
                <TextField
                  disabled={!teamId || hasPending}
                  fullWidth
                  label={`Score Equipe ${index + 1}`}
                  onChange={teamId ? handleScoreChange(teamId) : undefined}
                  slotProps={{ htmlInput: { min: 0 } }}
                  type="number"
                  value={score ?? ''}
                />
              </Box>
            )
          })}
        </Stack>

        <FormControl fullWidth>
          <InputLabel id="game-referee-label">Arbitre</InputLabel>
          <Select
            label="Arbitre"
            labelId="game-referee-label"
            onChange={handleSelectChange('refereeId')}
            value={formValue.refereeId ?? ''}
          >
            <MenuItem value="">Aucun</MenuItem>
            {teams.map((team) => (
              <MenuItem key={team.id} value={team.id}>
                {team.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

      </Stack>

      <Divider />

      <Stack direction="row" justifyContent="flex-end" spacing={1.5} sx={{ p: 2 }}>
        <Button onClick={onClose}>Annuler</Button>
        <Button disabled={isSubmitting} type="submit" variant="contained">
          {isSubmitting ? 'Sauvegarde...' : 'Sauvegarder'}
        </Button>
      </Stack>
    </Box>
  )
}

import type { ChangeEvent, FormEvent } from 'react'
import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Divider,
  FormControlLabel,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { fromDateTimeLocalValue, toDateTimeLocalValue } from '../../services/dateTimeLocal'
import type { PoolGamesPayload } from '../../services/gamesService'
import type { Phase } from '../../services/phasesService'
import type { Team } from '../../services/teamsService'
import { MultipleTeamSelect } from './MultipleTeamSelect'
import { PhaseSelect } from './PhaseSelect'

type CreatePoolGamesFormProps = {
  initialValue: PoolGamesPayload
  onClose: () => void
  onSubmit: (payload: PoolGamesPayload) => Promise<void>
  phases: Phase[]
  teams: Team[]
}

export const CreatePoolGamesForm = ({
  initialValue,
  onClose,
  onSubmit,
  phases,
  teams,
}: CreatePoolGamesFormProps) => {
  const [formValue, setFormValue] = useState<PoolGamesPayload>(initialValue)
  const [isLoadingReferencePhase, setIsLoadingReferencePhase] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const handleTextChange =
    (field: 'name' | 'court') => (event: ChangeEvent<HTMLInputElement>) => {
      setFormValue((currentValue) => ({ ...currentValue, [field]: event.target.value }))
    }

  const handleNumberChange =
    (field: 'breakDurationMinutes' | 'gameDurationMinutes') =>
    (event: ChangeEvent<HTMLInputElement>) => {
      setFormValue((currentValue) => ({
        ...currentValue,
        [field]: Number(event.target.value),
      }))
    }

  const handlePhaseChange = (phase?: Phase) => {
    setFormValue((currentValue) => ({ ...currentValue, parentPhaseId: phase?.id ?? '' }))
  }

  const updateTeamIds = (teamIds: Set<string>) => {
    setFormValue((currentValue) => {
      return {
        ...currentValue,
        assignReferees: teamIds.size < 3 ? false : currentValue.assignReferees,
        teamIds,
      }
    })
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitError(null)

    const name = formValue.name.trim()
    const court = formValue.court.trim()
    if (!formValue.parentPhaseId || !name || !court) {
      setSubmitError('Renseigne la phase parente, le nom de la poule et son terrain.')
      return
    }
    if (phases.some((phase) => phase.parentId === formValue.parentPhaseId && phase.name.trim() === name)) {
      setSubmitError(`Le nom « ${name} » est déjà utilisé sous cette phase.`)
      return
    }
    if (formValue.teamIds.size < 2) {
      setSubmitError('Selectionnez au moins deux equipes.')
      return
    }
    if (formValue.assignReferees && formValue.teamIds.size < 3) {
      setSubmitError('Selectionnez au moins trois equipes pour attribuer les arbitres.')
      return
    }
    if (
      formValue.startTime &&
      (!Number.isSafeInteger(formValue.gameDurationMinutes) || (formValue.gameDurationMinutes ?? 0) < 1)
    ) {
      setSubmitError('La duree des matchs doit etre un nombre entier positif.')
      return
    }
    if (
      formValue.startTime &&
      (!Number.isSafeInteger(formValue.breakDurationMinutes) || (formValue.breakDurationMinutes ?? -1) < 0)
    ) {
      setSubmitError('Le temps entre les matchs doit etre un nombre entier positif ou nul.')
      return
    }

    setIsSubmitting(true)
    try {
      await onSubmit({
        ...formValue,
        breakDurationMinutes: formValue.startTime ? formValue.breakDurationMinutes : undefined,
        court,
        gameDurationMinutes: formValue.startTime ? formValue.gameDurationMinutes : undefined,
        name,
      })
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'La creation des matchs a echoue.')
      setIsSubmitting(false)
    }
  }

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Stack spacing={1} sx={{ p: 3 }}>
        <Typography component="h2" fontWeight={800} variant="h5">
          Créer une poule
        </Typography>
      </Stack>

      <Divider />

      <Stack spacing={2.5} sx={{ flex: 1, overflowY: 'auto', p: 3 }}>
        {submitError ? <Alert severity="error">{submitError}</Alert> : null}

        <PhaseSelect
          label="Phase parente"
          onChange={handlePhaseChange}
          required
          showPath
          value={formValue.parentPhaseId}
        />

        <TextField
          fullWidth
          label="Nom de la poule"
          onChange={handleTextChange('name')}
          required
          slotProps={{ htmlInput: { maxLength: 255 } }}
          value={formValue.name}
        />

        <TextField
          fullWidth
          label="Heure de debut"
          onChange={(event) =>
            setFormValue((currentValue) => ({
              ...currentValue,
              startTime: fromDateTimeLocalValue(event.target.value),
            }))
          }
          helperText="Laissez vide si les horaires ne sont pas encore fixes."
          slotProps={{ inputLabel: { shrink: true } }}
          type="datetime-local"
          value={toDateTimeLocalValue(formValue.startTime)}
        />

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <TextField
            fullWidth
            disabled={!formValue.startTime}
            label="Duree d'un match (min)"
            onChange={handleNumberChange('gameDurationMinutes')}
            required={Boolean(formValue.startTime)}
            slotProps={{ htmlInput: { min: 1 } }}
            type="number"
            value={formValue.startTime ? formValue.gameDurationMinutes : ''}
          />
          <TextField
            fullWidth
            disabled={!formValue.startTime}
            label="Temps entre les matchs (min)"
            onChange={handleNumberChange('breakDurationMinutes')}
            required={Boolean(formValue.startTime)}
            slotProps={{ htmlInput: { min: 0 } }}
            type="number"
            value={formValue.startTime ? formValue.breakDurationMinutes : ''}
          />
        </Stack>

        <TextField
          fullWidth
          label="Terrain"
          onChange={handleTextChange('court')}
          required
          slotProps={{ htmlInput: { maxLength: 255 } }}
          value={formValue.court}
        />

        <MultipleTeamSelect
          onLoadingChange={setIsLoadingReferencePhase}
          onSelectedTeamIdsChange={updateTeamIds}
          selectedTeamIds={formValue.teamIds}
          teams={teams}
        />

        <FormControlLabel
          control={
            <Checkbox
              checked={formValue.assignReferees}
              disabled={formValue.teamIds.size < 3}
              onChange={(_event, checked) =>
                setFormValue((currentValue) => ({ ...currentValue, assignReferees: checked }))
              }
            />
          }
          label="Attribuer un arbitre parmi les equipes restantes"
        />
      </Stack>

      <Divider />

      <Stack direction="row" justifyContent="flex-end" spacing={1.5} sx={{ p: 2 }}>
        <Button onClick={onClose}>Annuler</Button>
        <Button
          disabled={isSubmitting || isLoadingReferencePhase || formValue.teamIds.size < 2 || !formValue.parentPhaseId}
          type="submit"
          variant="contained"
        >
          {isSubmitting ? 'Création…' : 'Créer la poule'}
        </Button>
      </Stack>
    </Box>
  )
}

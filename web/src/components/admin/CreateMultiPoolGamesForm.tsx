import { useState, type FormEvent } from 'react'
import { Alert, Box, Button, Checkbox, Divider, FormControlLabel, Stack, TextField, Typography } from '@mui/material'
import { fromDateTimeLocalValue, toDateTimeLocalValue } from '../../services/dateTimeLocal'
import type { MultiPoolGamesPayload } from '../../services/gamesService'
import type { Phase } from '../../services/phasesService'
import type { Team } from '../../services/teamsService'
import { MultipleTeamSelect } from './MultipleTeamSelect'
import { PhaseSelect } from './PhaseSelect'

type CreateMultiPoolGamesFormProps = {
  onClose: () => void
  onSubmit: (payload: MultiPoolGamesPayload) => Promise<void>
  phases: Phase[]
  teams: Team[]
}

type Pool = MultiPoolGamesPayload['pools'][number]

export const CreateMultiPoolGamesForm = ({ onClose, onSubmit, phases, teams }: CreateMultiPoolGamesFormProps) => {
  const [parentPhaseId, setParentPhaseId] = useState('')
  const [teamIds, setTeamIds] = useState(new Set<string>())
  const [teamsPerPoolValue, setTeamsPerPoolValue] = useState('4')
  const [randomizeTeams, setRandomizeTeams] = useState(false)
  const [assignReferees, setAssignReferees] = useState(false)
  const [startTime, setStartTime] = useState<Date>()
  const [gameDuration, setGameDuration] = useState('15')
  const [breakDuration, setBreakDuration] = useState('5')
  const [draftPools, setDraftPools] = useState<Partial<Record<number, Pool>>>({})
  const [isLoadingTeams, setIsLoadingTeams] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const teamsPerPool = Number(teamsPerPoolValue)
  const hasValidPoolSize = Number.isSafeInteger(teamsPerPool) && teamsPerPool >= 2
  const canAssignReferees = hasValidPoolSize && teamsPerPool >= 3
  const poolCount = hasValidPoolSize && teamIds.size % teamsPerPool === 0 ? teamIds.size / teamsPerPool : 0
  const pools = Array.from({ length: poolCount }, (_, index) =>
    draftPools[index] ?? { name: `Poule ${index + 1}`, court: '' },
  )
  const teamNames = new Map(teams.map(({ id, name }) => [id, name]))
  const selectedTeamNames = Array.from(teamIds, (id) => teamNames.get(id))
  const canSubmit = parentPhaseId && poolCount > 0 && !isLoadingTeams && !isSubmitting

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!canSubmit) return

    const definitions = pools.map(({ name, court }) => ({ name: name.trim(), court: court.trim() }))
    const names = new Set(phases.filter((phase) => phase.parentId === parentPhaseId).map((phase) => phase.name.trim()))
    for (const { name, court } of definitions) {
      if (!name || !court) {
        setSubmitError('Renseigne un nom et un terrain pour chaque poule.')
        return
      }
      if (names.has(name)) {
        setSubmitError(`Le nom « ${name} » est déjà utilisé sous cette phase.`)
        return
      }
      names.add(name)
    }

    setSubmitError(null)
    setIsSubmitting(true)
    try {
      await onSubmit({
        parentPhaseId,
        teamIds: Array.from(teamIds),
        teamsPerPool,
        randomizeTeams,
        assignReferees: canAssignReferees && assignReferees,
        startTime,
        gameDurationMinutes: startTime ? Number(gameDuration) : undefined,
        breakDurationMinutes: startTime ? Number(breakDuration) : undefined,
        pools: definitions,
      })
    } catch {
      setSubmitError('La création des poules a échoué. Vérifie les informations saisies puis réessaie.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Typography component="h2" fontWeight={800} variant="h5" sx={{ p: 3 }}>
        Créer plusieurs poules
      </Typography>
      <Divider />
      <Stack spacing={2.5} sx={{ flex: 1, overflowY: 'auto', p: 3 }}>
        {submitError ? <Alert severity="error">{submitError}</Alert> : null}
        <PhaseSelect label="Phase parente" onChange={(phase) => setParentPhaseId(phase?.id ?? '')} required
          showPath value={parentPhaseId} />
        <TextField
          label="Équipes par poule"
          onChange={(event) => {
            const value = event.target.value
            setTeamsPerPoolValue(value)
            if (Number(value) < 3) setAssignReferees(false)
          }}
          required
          slotProps={{ htmlInput: { min: 2 } }}
          type="number"
          value={teamsPerPoolValue}
        />
        <MultipleTeamSelect
          onLoadingChange={setIsLoadingTeams}
          onSelectedTeamIdsChange={setTeamIds}
          selectedTeamIds={teamIds}
          teams={teams}
        />
        <Stack spacing={0.5}>
          <FormControlLabel
            control={<Checkbox checked={randomizeTeams} onChange={(_, checked) => setRandomizeTeams(checked)} />}
            label="Répartir les équipes aléatoirement"
          />
          {!randomizeTeams && selectedTeamNames.length > 0 ? (
            <Typography color="text.secondary" variant="body2">
              Ordre de sélection&nbsp;: {selectedTeamNames.join(', ')}
            </Typography>
          ) : null}
          <FormControlLabel
            control={
              <Checkbox checked={canAssignReferees && assignReferees} disabled={!canAssignReferees}
                onChange={(_, checked) => setAssignReferees(checked)} />
            }
            label="Attribuer automatiquement un arbitre par match"
          />
          {!canAssignReferees ? (
            <Typography color="text.secondary" variant="body2">L’arbitrage nécessite trois équipes par poule.</Typography>
          ) : null}
        </Stack>
        {hasValidPoolSize && teamIds.size > 0 && poolCount === 0 ? (
          <Alert severity="info" role="status">Le nombre d’équipes sélectionnées doit être un multiple de {teamsPerPool}.</Alert>
        ) : null}
        {pools.map((pool, index) => (
          <Stack key={index} direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <TextField fullWidth label={`Nom de la poule ${index + 1}`} required value={pool.name}
              slotProps={{ htmlInput: { maxLength: 255 } }}
              onChange={(event) => setDraftPools({ ...draftPools, [index]: { ...pool, name: event.target.value } })}
            />
            <TextField fullWidth label={`Terrain de la poule ${index + 1}`} required value={pool.court}
              slotProps={{ htmlInput: { maxLength: 255 } }}
              onChange={(event) => setDraftPools({ ...draftPools, [index]: { ...pool, court: event.target.value } })}
            />
          </Stack>
        ))}
        <TextField
          helperText="Facultatif. Si renseignée, cette heure s’applique à chaque poule."
          label="Heure de début"
          onChange={(event) => setStartTime(fromDateTimeLocalValue(event.target.value))}
          slotProps={{ inputLabel: { shrink: true } }}
          type="datetime-local"
          value={toDateTimeLocalValue(startTime)}
        />
        {startTime ? (
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <TextField fullWidth label="Durée d’un match (min)" required value={gameDuration}
              onChange={(event) => setGameDuration(event.target.value)}
              slotProps={{ htmlInput: { min: 1 } }}
              type="number"
            />
            <TextField fullWidth label="Temps entre les matchs (min)" required value={breakDuration}
              onChange={(event) => setBreakDuration(event.target.value)}
              slotProps={{ htmlInput: { min: 0 } }}
              type="number"
            />
          </Stack>
        ) : null}
      </Stack>
      <Divider />
      <Stack direction="row" justifyContent="flex-end" spacing={1.5} sx={{ p: 2 }}>
        <Button disabled={isSubmitting} onClick={onClose}>Annuler</Button>
        <Button disabled={!canSubmit} type="submit" variant="contained">
          {isSubmitting ? 'Création…' : 'Créer les poules'}
        </Button>
      </Stack>
    </Box>
  )
}

import { type Ref, useMemo, useState } from 'react'
import TuneIcon from '@mui/icons-material/Tune'
import RestartAltIcon from '@mui/icons-material/RestartAlt'
import {
  Autocomplete, Badge, Box, Button, Card, Chip, Drawer, IconButton,
  Stack, TextField, Typography,
} from '@mui/material'
import { GameStatus } from '../../generated/api-client'
import { emptyGameFilters, type GameFilters } from '../../hooks/useAdminGamesPreferences'
import type { Game } from '../../services/gamesService'
import { statusLabelByValue } from '../../services/gameStatus'
import type { Phase } from '../../services/phasesService'
import type { Team } from '../../services/teamsService'
import { PhaseSelect } from './PhaseSelect'

type Props = {
  columnsContainerRef?: Ref<HTMLDivElement>
  games: Game[]
  teams: Team[]
  phases: Phase[]
  count: number
  filters: GameFilters
  onChange: (filters: GameFilters) => void
  isMobile: boolean
}

export function AdminGamesFilters({ games, teams, phases, count, filters, onChange, isMobile, columnsContainerRef }: Props) {
  const [open, setOpen] = useState(false)
  const courts = useMemo(() => [...new Set(games.map(game => game.court))]
    .sort((a, b) => a.localeCompare(b, 'fr', { numeric: true })), [games])
  const team = teams.find(({ id }) => id === filters.teamId)
  const phase = phases.find(({ id }) => id === filters.phaseId)
  const update = (patch: Partial<GameFilters>) => onChange({ ...filters, ...patch })
  const chips = [
    ...(filters.phaseId ? [{ label: phase?.name ?? 'Phase', remove: () => update({ phaseId: '' }) }] : []),
    ...filters.courts.map(court => ({
      label: court || 'Sans terrain',
      remove: () => update({ courts: filters.courts.filter(value => value !== court) }),
    })),
    ...filters.statuses.map(status => ({
      label: statusLabelByValue[status],
      remove: () => update({ statuses: filters.statuses.filter(value => value !== status) }),
    })),
    ...(filters.teamId ? [{ label: team?.name ?? 'Équipe', remove: () => update({ teamId: '' }) }] : []),
  ]
  const fields = (
    <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: {
      xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'minmax(220px, 1.3fr) repeat(3, minmax(0, 1fr))',
    } }}>
      <PhaseSelect condensed allowEmpty showPath emptyLabel="Toutes les phases"
        value={filters.phaseId} onChange={value => update({ phaseId: value?.id ?? '' })} />
      <Autocomplete multiple size="small" disableCloseOnSelect options={courts}
        getOptionLabel={court => court || 'Sans terrain'}
        value={filters.courts} onChange={(_, values) => update({ courts: values })}
        noOptionsText="Aucun terrain"
        renderInput={params => <TextField {...params} label="Terrain" />} />
      <Autocomplete multiple size="small" disableCloseOnSelect options={Object.values(GameStatus)}
        getOptionLabel={status => statusLabelByValue[status]}
        value={filters.statuses} onChange={(_, values) => update({ statuses: values })}
        noOptionsText="Aucun statut"
        renderInput={params => <TextField {...params} label="Statut" />} />
      <Autocomplete size="small" options={teams} value={team ?? null}
        getOptionKey={option => option.id} getOptionLabel={option => option.name}
        onChange={(_, value) => update({ teamId: value?.id ?? '' })}
        noOptionsText="Aucune équipe"
        renderInput={params => <TextField {...params} label="Équipe" />} />
    </Box>
  )
  const reset = chips.length > 0 && (
    <Button size="small" startIcon={<RestartAltIcon />} onClick={() => onChange(emptyGameFilters)}
      sx={{ textTransform: 'none' }}>Réinitialiser</Button>
  )
  const results = `${count} match${count > 1 ? 's' : ''} sur ${games.length}`
  return (
    <Card variant="outlined" sx={{ p: { xs: 1.5, sm: 2.5 }, borderRadius: 3 }}>
      <Stack spacing={2}>
        {isMobile ? (
          <>
            <Drawer anchor="bottom" open={open} onClose={() => setOpen(false)}
              slotProps={{ paper: { sx: { borderRadius: '24px 24px 0 0' } } }}>
              <Stack spacing={3} sx={{ p: 3 }}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="h6">Filtres</Typography>{reset}
                </Stack>
                {fields}
                <Button variant="contained" onClick={() => setOpen(false)}>Voir {results}</Button>
              </Stack>
            </Drawer>
            {chips.length > 0 && (
              <Stack direction="row" flexWrap="wrap" gap={1}>
                {chips.map(({ label, remove }, index) => (
                  <Chip key={index} size="small" label={label} onDelete={remove} />
                ))}
              </Stack>
            )}
          </>
        ) : fields}
        <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap" minHeight={30}>
          <Typography role="status" sx={{ mr: 'auto' }} variant="body2" color="text.secondary">{results}</Typography>
          {isMobile && reset ? (
            <IconButton aria-label="Réinitialiser" color="primary" onClick={() => onChange(emptyGameFilters)}>
              <RestartAltIcon />
            </IconButton>
          ) : reset}
          <Box ref={columnsContainerRef} sx={{ display: 'flex' }} />
          {isMobile && (
            <IconButton aria-label="Filtrer les matchs" color="primary" onClick={() => setOpen(true)}>
              <Badge badgeContent={chips.length} color="secondary"><TuneIcon /></Badge>
            </IconButton>
          )}
        </Stack>
      </Stack>
    </Card>
  )
}

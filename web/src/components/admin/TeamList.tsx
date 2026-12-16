import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import CloseIcon from '@mui/icons-material/Close'
import SearchIcon from '@mui/icons-material/Search'
import {
  Box,
  Button,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import { useMemo, useState } from 'react'
import type { Team } from '../../services/teamsService'
import { DeleteButton } from './DeleteButton'

type TeamListProps = {
  onDelete: (team: Team) => Promise<void> | void
  onEdit: (team: Team) => void
  onToggleCheckIn: (team: Team) => void
  pendingTeamIds: string[]
  teams: Team[]
}

type SortDirection = 'ascending' | 'descending'

const normalizeSearchValue = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr')

const teamNameCollator = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' })

export const TeamList = ({ onDelete, onEdit, onToggleCheckIn, pendingTeamIds, teams }: TeamListProps) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [sortDirection, setSortDirection] = useState<SortDirection>('ascending')

  const displayedTeams = useMemo(() => {
    const normalizedQuery = normalizeSearchValue(searchQuery.trim())
    const matchingTeams = normalizedQuery
      ? teams.filter((team) => normalizeSearchValue(team.name).includes(normalizedQuery))
      : teams

    return [...matchingTeams].sort((teamA, teamB) => {
      const comparison = teamNameCollator.compare(teamA.name, teamB.name)
      return sortDirection === 'ascending' ? comparison : -comparison
    })
  }, [searchQuery, sortDirection, teams])

  return (
    <Box>
      <Stack direction="row" spacing={1.25} sx={{ mb: 2.25 }}>
        <TextField
          fullWidth
          hiddenLabel
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder="Rechercher une équipe…"
          size="small"
          slotProps={{ htmlInput: { 'aria-label': 'Rechercher une équipe' } }}
          value={searchQuery}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon color="action" fontSize="small" />
              </InputAdornment>
            ),
            endAdornment: searchQuery ? (
              <InputAdornment position="end">
                <Typography variant="caption" role="status" sx={{ mr: 1, whiteSpace: 'nowrap' }}>
                  {displayedTeams.length} / {teams.length}
                </Typography>
                <IconButton
                  aria-label="Effacer la recherche"
                  edge="end"
                  onClick={() => setSearchQuery('')}
                  size="small"
                >
                  <CloseIcon fontSize="small" />
                </IconButton>
              </InputAdornment>
            ) : null,
          }}
          sx={{
            minWidth: 0,
            '& .MuiOutlinedInput-root': {
              bgcolor: 'action.hover',
              borderRadius: 3,
              minHeight: 44,
              '& fieldset': { borderColor: 'transparent' },
              '&:hover fieldset': { borderColor: 'divider' },
            },
          }}
        />
        <Tooltip title="Inverser l’ordre alphabétique">
          <Button
            aria-label={sortDirection === 'ascending' ? 'Tri actuel A à Z. Inverser en Z à A' : 'Tri actuel Z à A. Inverser en A à Z'}
            color="inherit"
            onClick={() => setSortDirection((current) => current === 'ascending' ? 'descending' : 'ascending')}
            variant="outlined"
            sx={{ borderColor: 'divider', borderRadius: 3, minHeight: 44, px: 2, fontWeight: 600, flexShrink: 0, whiteSpace: 'nowrap' }}
          >
            {sortDirection === 'ascending' ? 'A → Z' : 'Z → A'}
          </Button>
        </Tooltip>
      </Stack>

      {displayedTeams.length === 0 ? (
        <Stack alignItems="center" spacing={0.5} sx={{ px: 2, py: 6, textAlign: 'center' }}>
          <SearchIcon color="disabled" sx={{ fontSize: 36 }} />
          <Typography fontWeight={700}>Aucune équipe trouvée</Typography>
          <Typography color="text.secondary" variant="body2">
            Essayez avec un autre nom ou effacez la recherche.
          </Typography>
        </Stack>
      ) : (
        <Box
          component="ul"
          sx={{
            display: 'grid',
            columnGap: 1.75,
            rowGap: 1.25,
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' },
            listStyle: 'none',
            m: 0,
            p: 0,
          }}
        >
          {displayedTeams.map((team) => (
            <Paper
              component="li"
              data-team-name={team.name}
              key={team.id}
              variant="outlined"
              sx={{
                alignItems: 'center',
                borderRadius: 3.5,
                display: 'flex',
                minHeight: 66,
                pl: 2,
                pr: 1,
                py: 1,
                '& .MuiIconButton-root': {
                  p: 1,
                  '@media (pointer: coarse)': { minWidth: 44, minHeight: 44 },
                },
                transition: 'background-color 150ms ease',
                '&:hover': { bgcolor: 'action.hover' },
                '& .team-actions': { opacity: { xs: 1, md: 0.45 }, transition: 'opacity 150ms ease' },
                '&:hover .team-actions, &:focus-within .team-actions': { opacity: 1 },
              }}
            >
              <Typography fontWeight={600} fontSize={15} sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere', mr: 1 }}>
                {team.name}
              </Typography>
              <Tooltip title={team.checkedIn ? 'Présence confirmée – annuler' : 'Présence à confirmer'}>
                <span className={team.checkedIn ? undefined : 'team-actions'}>
                  <IconButton
                    aria-label={`Présence de l’équipe ${team.name}`}
                    aria-pressed={!!team.checkedIn}
                    color={team.checkedIn ? 'success' : 'default'}
                    loading={pendingTeamIds.includes(team.id)}
                    onClick={() => onToggleCheckIn(team)}
                    size="small"
                  >
                    <CheckCircleIcon sx={{ fontSize: 22 }} />
                  </IconButton>
                </span>
              </Tooltip>
              <Stack
                className="team-actions"
                direction="row"
                sx={{ flexShrink: 0 }}
              >
                <Tooltip title="Modifier">
                  <IconButton
                    aria-label={`Editer ${team.name}`}
                    disabled={pendingTeamIds.includes(team.id)}
                    onClick={() => onEdit(team)}
                    size="small"
                  >
                    <EditOutlinedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Supprimer">
                  <Box component="span" sx={{ display: 'inline-flex' }}>
                    <DeleteButton ariaLabel={`Supprimer ${team.name}`} onConfirm={() => onDelete(team)} />
                  </Box>
                </Tooltip>
              </Stack>
            </Paper>
          ))}
        </Box>
      )}
    </Box>
  )
}

import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined'
import LinkIcon from '@mui/icons-material/Link'
import type { ChangeEventHandler } from 'react'
import { useState } from 'react'
import { Box, Button, ButtonBase, FormControl, InputLabel, MenuItem, Select, Stack, TextField, Typography } from '@mui/material'
import type { GameContestantChoice } from '../../generated/api-client'
import type { Game } from '../../services/gamesService'
import type { Team } from '../../services/teamsService'

type GameParticipantFieldProps = {
  contestant: GameContestantChoice
  index: number
  teams: Team[]
  sourceGames: Game[]
  score?: number
  scoreDisabled: boolean
  onSelectTeam: (teamId: string) => void
  onEditLink: () => void
  onScoreChange: (teamId: string) => ChangeEventHandler<HTMLInputElement>
}

type RuleParticipantProps = Pick<GameParticipantFieldProps, 'index' | 'onEditLink'> & {
  sourceLabel: string
  sourceDescription: string
  onChooseTeam: () => void
}

const RuleActions = ({ onEditLink, onChooseTeam }: Pick<RuleParticipantProps, 'onEditLink' | 'onChooseTeam'>) => (
  <Stack direction="row" spacing={1} flexWrap="wrap">
    <Button size="small" variant="outlined" startIcon={<LinkIcon />} onClick={onEditLink}
      sx={{ textTransform: 'none', minHeight: 32, px: 1, py: 0, '& .MuiButton-startIcon svg': { fontSize: 18 } }}>
      Modifier le lien
    </Button>
    <Button size="small" variant="outlined" startIcon={<GroupsOutlinedIcon />} onClick={onChooseTeam}
      sx={{ textTransform: 'none', minHeight: 32, px: 1, py: 0, '& .MuiButton-startIcon svg': { fontSize: 18 } }}>
      Choisir une équipe
    </Button>
  </Stack>
)

const ParticipantScore = ({ index, teamId, score, disabled, onChange }: {
  index: number
  teamId: string
  score?: number
  disabled: boolean
  onChange: GameParticipantFieldProps['onScoreChange']
}) => (
  <TextField
    disabled={disabled}
    fullWidth
    label="Score"
    onChange={onChange(teamId)}
    slotProps={{ htmlInput: { min: 0, 'aria-label': `Score Equipe ${index + 1}` } }}
    type="number"
    value={score ?? ''}
  />
)

const PendingRuleParticipant = ({ index, sourceLabel, sourceDescription, onEditLink, onChooseTeam }: RuleParticipantProps) => (
  <Stack spacing={1}>
    <Box component="fieldset" sx={{
      m: 0, minWidth: 0, border: 1, borderColor: 'divider', borderRadius: 1,
      px: 1.75, pt: 0.5, pb: 1.5,
    }}>
      <Typography component="legend" sx={{
        px: 0.5, color: 'text.secondary', fontSize: '0.75rem',
        lineHeight: 1.4375, letterSpacing: '0.00938em',
      }}>
        Participant {index + 1}
      </Typography>
      <Typography fontWeight={700} variant="body2">{sourceLabel}</Typography>
      <Typography color="text.secondary" variant="body2" sx={{ overflowWrap: 'anywhere' }}>
        {sourceDescription}
      </Typography>
    </Box>
    <RuleActions onEditLink={onEditLink} onChooseTeam={onChooseTeam} />
  </Stack>
)

const ResolvedRuleParticipant = ({
  index, teamId, teamName, sourceLabel, sourceDescription, score, scoreDisabled,
  onEditLink, onChooseTeam, onScoreChange,
}: RuleParticipantProps & Pick<GameParticipantFieldProps, 'score' | 'scoreDisabled' | 'onScoreChange'> & {
  teamId: string
  teamName?: string
}) => {
  const [expanded, setExpanded] = useState(false)

  return (
    <Stack spacing={1}>
      <Box sx={{
        alignItems: 'start', display: 'grid', gap: 1.5,
        gridTemplateColumns: { xs: '1fr', sm: 'minmax(0, 1fr) 130px' },
      }}>
        <FormControl fullWidth variant="outlined" sx={{ minWidth: 0 }}>
          <InputLabel htmlFor={`linked-participant-${index}`} shrink sx={{ bgcolor: 'background.paper', px: 0.5 }}>
            Participant {index + 1}
          </InputLabel>
          <ButtonBase
            id={`linked-participant-${index}`}
            aria-label={`Afficher la règle du participant ${index + 1}`}
            aria-controls={`linked-participant-details-${index}`}
            aria-expanded={expanded}
            onClick={() => setExpanded((current) => !current)}
            sx={{ height: 56, width: 1, px: 1.75, border: 1, borderColor: 'divider', borderRadius: 1,
              justifyContent: 'space-between', textAlign: 'left',
              '&.Mui-focusVisible': { borderColor: 'text.primary', borderWidth: 2 } }}
          >
            <Typography noWrap sx={{ minWidth: 0, flex: 1, fontSize: '1rem' }}>{teamName ?? sourceLabel}</Typography>
            <ExpandMoreIcon sx={{ color: 'text.secondary', ml: 1, transform: expanded ? 'rotate(180deg)' : 'none' }} />
            <Typography color="text.secondary" variant="caption" sx={{
              position: 'absolute', bottom: 1, left: 14, fontSize: '0.65rem', lineHeight: 1,
            }}>
              Issu d’une règle
            </Typography>
          </ButtonBase>
        </FormControl>
        <ParticipantScore index={index} teamId={teamId} score={score} disabled={scoreDisabled} onChange={onScoreChange} />
      </Box>
      {expanded && (
        <Stack id={`linked-participant-details-${index}`} spacing={1}
          sx={{ pl: 1, borderLeft: 2, borderColor: 'divider' }}>
          <Typography variant="body2" fontWeight={700}>{sourceLabel} du match</Typography>
          <Typography color="text.secondary" variant="body2" sx={{ overflowWrap: 'anywhere' }}>
            {sourceDescription}
          </Typography>
          <RuleActions onEditLink={onEditLink} onChooseTeam={onChooseTeam} />
        </Stack>
      )}
    </Stack>
  )
}

const TeamParticipant = ({
  index, teamId, teams, sourceGames, score, scoreDisabled, choosingTeam,
  onSelectTeam, onCloseTeam, onEditLink, onScoreChange,
}: Omit<GameParticipantFieldProps, 'contestant'> & {
  teamId?: string
  choosingTeam: boolean
  onCloseTeam: () => void
}) => (
  <Stack spacing={1}>
    <Box sx={{
      alignItems: 'start', display: 'grid', gap: 1.5,
      gridTemplateColumns: {
        xs: '1fr',
        sm: teamId && !choosingTeam
          ? 'minmax(0, 1fr) 130px'
          : sourceGames.length > 0 ? 'minmax(0, 1fr) 24px minmax(0, 1fr)' : '1fr',
      },
    }}>
      <FormControl fullWidth required>
        <InputLabel shrink id={`game-contestant-${index}-label`}>Participant {index + 1}</InputLabel>
        <Select
          label={`Participant ${index + 1}`}
          labelId={`game-contestant-${index}-label`}
          displayEmpty
          open={choosingTeam ? true : undefined}
          onClose={onCloseTeam}
          onChange={(event) => onSelectTeam(event.target.value)}
          renderValue={(value) => value
            ? teams.find((team) => team.id === value)?.name
            : <Typography color="text.secondary">Choisir une équipe</Typography>}
          value={choosingTeam ? '' : teamId ?? ''}
        >
          {teams.map((team) => <MenuItem key={team.id} value={team.id}>{team.name}</MenuItem>)}
        </Select>
      </FormControl>
      {(!teamId || choosingTeam) && sourceGames.length > 0 && (
        <Typography fontWeight={700} variant="body2" sx={{ alignSelf: 'center', textAlign: 'center' }}>OU</Typography>
      )}
      {teamId && !choosingTeam ? (
        <ParticipantScore index={index} teamId={teamId} score={score} disabled={scoreDisabled} onChange={onScoreChange} />
      ) : sourceGames.length > 0 ? (
        <Button variant="outlined" startIcon={<LinkIcon />} onClick={onEditLink}
          sx={{ minHeight: 56, textAlign: 'left', textTransform: 'none', px: 1, lineHeight: 1.2 }}>
          Lier à un autre match
        </Button>
      ) : null}
    </Box>
    {teamId && !choosingTeam && sourceGames.length > 0 && (
      <Button size="small" variant="outlined" startIcon={<LinkIcon />} onClick={onEditLink}
        sx={{ alignSelf: 'flex-start', textTransform: 'none', minHeight: 32, px: 1, py: 0,
          '& .MuiButton-startIcon svg': { fontSize: 18 } }}>
        Lier à un match
      </Button>
    )}
  </Stack>
)

export const GameParticipantField = ({ contestant, index, teams, sourceGames, score, scoreDisabled,
  onSelectTeam, onEditLink, onScoreChange }: GameParticipantFieldProps) => {
  const [choosingTeam, setChoosingTeam] = useState(false)
  const { teamId, rule } = contestant
  const sourceGame = rule && sourceGames.find((game) => game.id === rule.sourceGameId)
  const sourceLabel = rule && `${rule.outcome === 'WINNER' ? 'Vainqueur' : 'Perdant'} attendu`
  const sourceDescription = sourceGame
    ? [
      sourceGame.contestants.map((slot) => slot.team?.name ?? 'En attente').join(' – '),
      (sourceGame.phasePath?.length ? sourceGame.phasePath : [sourceGame.phase])
        .map((phase) => phase.name).join(' › '),
      sourceGame.court || 'Terrain à définir',
      sourceGame.time
        ? new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' }).format(sourceGame.time)
        : 'Horaire à définir',
    ].join(' · ')
    : 'Informations du match source indisponibles.'

  const chooseTeam = () => setChoosingTeam(true)
  const ruleProps = { index, sourceLabel: sourceLabel ?? '', sourceDescription, onEditLink, onChooseTeam: chooseTeam }

  return (
    <Box sx={{ borderBottom: index === 0 ? 1 : 0, borderColor: 'divider', pb: 2, pt: index ? 1 : 0 }}>
      {rule && !choosingTeam ? teamId ? (
        <ResolvedRuleParticipant {...ruleProps} teamId={teamId}
          teamName={teams.find((team) => team.id === teamId)?.name}
          score={score} scoreDisabled={scoreDisabled} onScoreChange={onScoreChange} />
      ) : (
        <PendingRuleParticipant {...ruleProps} />
      ) : (
        <TeamParticipant index={index} teamId={teamId} teams={teams} sourceGames={sourceGames}
          score={score} scoreDisabled={scoreDisabled} choosingTeam={choosingTeam}
          onSelectTeam={(id) => { onSelectTeam(id); setChoosingTeam(false) }}
          onCloseTeam={() => setChoosingTeam(false)} onEditLink={onEditLink} onScoreChange={onScoreChange} />
      )}
    </Box>
  )
}

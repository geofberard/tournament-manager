import { useState } from 'react'
import { alpha, Box, InputBase, Stack, Typography } from '@mui/material'
import SportsVolleyballIcon from '@mui/icons-material/SportsVolleyball'
import type { Team } from '../../generated/api-client'
import { CounterButton } from './CounterButton'

type CounterBoxProps = {
  team: Team
  score: number
  highlight: boolean
  onChangeScore: (teamId: string, delta: number) => void
  onSetScore: (teamId: string, score: number) => void
}

export const CounterBox = ({ team, score, highlight, onChangeScore, onSetScore }: CounterBoxProps) => {
  const [isScoreEmpty, setIsScoreEmpty] = useState(false)

  return (
    <Box
      component="li"
      sx={(theme) => ({
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr) auto',
        alignItems: 'center',
        gap: { xs: 0.75, sm: 1.5 },
        px: { xs: 1, sm: 1.5 },
        py: 1,
        '& + li': { borderTop: 1, borderColor: 'divider' },
        bgcolor: highlight ? alpha(theme.palette.secondary.light, 0.2) : undefined,
      })}
    >
      <Stack direction="row" alignItems="center" gap={0.5} sx={{ minWidth: 0 }}>
        <Typography
          component="h2"
          noWrap
          title={team.name}
          sx={{ fontSize: { xs: '0.875rem', sm: '1rem' }, fontWeight: 800, lineHeight: 1.3, minWidth: 0 }}
        >
          {team.name}
        </Typography>
        {highlight && (
          <SportsVolleyballIcon titleAccess="Dernier point" sx={{ color: 'secondary.dark', fontSize: 16 }} />
        )}
      </Stack>

      <Stack
        direction="row"
        sx={{ bgcolor: 'action.hover', borderRadius: 2.5, border: 1, borderColor: 'divider' }}
      >
        <CounterButton
          action="remove"
          label={`Retirer un point à ${team.name}`}
          disabled={score === 0}
          onClick={() => onChangeScore(team.id, -1)}
        />
        <InputBase
          value={isScoreEmpty ? '' : score}
          onChange={(event) => {
            const value = event.target.value
            if (!/^\d*$/.test(value)) return
            setIsScoreEmpty(value === '')
            if (value) onSetScore(team.id, Number(value))
          }}
          onFocus={(event) => event.target.select()}
          onBlur={() => setIsScoreEmpty(false)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.target.blur()
          }}
          inputProps={{
            'aria-label': `Score de ${team.name}`,
            inputMode: 'numeric',
            maxLength: 10,
          }}
          sx={{
            width: '2.75rem',
            minHeight: 44,
            borderRadius: 1.5,
            bgcolor: 'primary.main',
            color: highlight ? 'secondary.light' : 'primary.contrastText',
            fontSize: '1.0625rem',
            fontWeight: 850,
            fontVariantNumeric: 'tabular-nums',
            '&.Mui-focused': { outline: '2px solid', outlineColor: 'secondary.dark', outlineOffset: 1 },
            '& .MuiInputBase-input': { height: 44, p: 0, textAlign: 'center' },
          }}
        />
        <CounterButton
          action="add"
          label={`Ajouter un point à ${team.name}`}
          onClick={() => onChangeScore(team.id, 1)}
        />
      </Stack>
    </Box>
  )
}

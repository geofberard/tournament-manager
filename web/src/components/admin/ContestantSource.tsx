import { useState } from 'react'
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'
import { Box, Stack, Tooltip, Typography } from '@mui/material'
import type { GameContestantChoice } from '../../generated/api-client'
import type { Game } from '../../services/gamesService'

type ContestantSourceProps = {
  name?: string
  rule?: GameContestantChoice['rule']
  games: Game[]
}

const timeFormatter = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' })

export const ContestantSource = ({ name, rule, games }: ContestantSourceProps) => {
  const [open, setOpen] = useState(false)
  const label = name || 'En attente'
  if (!rule) return <Typography variant="body2" color={name ? 'text.primary' : 'text.secondary'}>{label}</Typography>

  const source = games.find((game) => game.id === rule.sourceGameId)
  const outcome = rule.outcome === 'WINNER' ? 'Vainqueur attendu' : 'Perdant attendu'
  const preview = (
    <Stack spacing={0.5} sx={{ p: 0.5 }}>
      <Typography variant="subtitle2">{outcome}</Typography>
      {source ? (
        <>
          <Typography variant="body2" fontWeight={700}>
            {source.contestants.map((slot) => slot.team?.name || 'En attente').join(' – ')}
          </Typography>
          <Typography variant="body2">
            {(source.phasePath?.length ? source.phasePath : [source.phase]).map((phase) => phase.name).join(' › ')}
          </Typography>
          <Typography variant="body2">
            {[source.court || 'Terrain à définir', source.time ? timeFormatter.format(source.time) : 'Horaire à définir'].join(' · ')}
          </Typography>
        </>
      ) : <Typography variant="body2">Informations du match source indisponibles.</Typography>}
    </Stack>
  )

  return (
    <Tooltip title={preview} open={open} onOpen={() => setOpen(true)} onClose={() => setOpen(false)}
      describeChild placement="top" arrow>
      <Box component="span" role="button" tabIndex={0}
        aria-label={name ? `Provenance de ${label}` : 'Provenance du participant en attente'}
        onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
        onMouseDown={(event) => event.stopPropagation()}
        onClick={(event) => { event.stopPropagation(); setOpen(true) }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            event.stopPropagation()
            setOpen(true)
          }
          if (event.key === 'Escape') { event.stopPropagation(); setOpen(false) }
        }}
        sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, cursor: 'help',
          color: name ? 'text.primary' : 'text.secondary', borderRadius: 0.5, fontSize: '0.875rem' }}>
        {label}<InfoOutlinedIcon sx={{ fontSize: 16 }} />
      </Box>
    </Tooltip>
  )
}

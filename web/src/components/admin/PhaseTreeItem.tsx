import { useState } from 'react'
import AddIcon from '@mui/icons-material/Add'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { Box, ButtonBase, Collapse, IconButton, Stack, Tooltip, Typography } from '@mui/material'
import type { PhaseNode } from '../../hooks/usePhaseTree'
import type { Phase } from '../../services/phasesService'
import { MarkdownContent } from '../shared/MarkdownContent'
import { DeleteButton } from './DeleteButton'

export type PhaseActions = {
  onAddChild: (parent: Phase) => void
  onDelete: (phase: Phase) => Promise<void> | void
  onEdit: (phase: Phase) => void
}

type PhaseTreeItemProps = PhaseActions & {
  node: PhaseNode
  depth?: number
  root?: boolean
  defaultOpen?: boolean
}

export const PhaseTreeItem = ({ node, root = false, depth = 0, defaultOpen = true, ...actions }: PhaseTreeItemProps) => {
  const [open, setOpen] = useState(defaultOpen)
  const { phase, subPhases } = node
  const details = phase.details?.trim()
  const childCount = subPhases?.length ?? 0
  const expandable = Boolean(childCount || details)
  const typeLabel = phase.type === 'POOL' ? 'Poules' : phase.type === 'BRACKET' ? 'Élimination' : 'Organisation'
  const label = root ? `${phase.name} ${typeLabel}` : `${open ? 'Réduire' : 'Développer'} ${phase.name}`

  return (
    <Box
      component={root ? 'div' : 'li'}
      sx={{
        position: 'relative',
        containerType: root ? 'inline-size' : undefined,
        '--indent': { xs: depth > 4 ? '6px' : '16px', sm: depth > 8 ? '10px' : '32px' },
        '--axis': { xs: '15px', sm: '24px' },
        pl: root ? 0 : 'var(--indent)',
        ...(!root && {
          '&::before': {
            content: '""', position: 'absolute', left: 'var(--axis)', top: 0,
            bottom: 0, borderLeft: 1, borderColor: 'divider',
          },
          '&:last-child::before': { display: 'none' },
        }),
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        sx={{
          position: 'relative',
          minHeight: root ? 62 : 46,
          px: { xs: 0.5, sm: 1.5 },
          isolation: 'isolate',
          // Keep the highlight as wide as the root, regardless of the row's indentation.
          '&::after': {
            content: '""', position: 'absolute', insetBlock: 0, right: 0, width: '100cqw',
            zIndex: -1, bgcolor: root && expandable && open ? 'action.hover' : 'transparent',
          },
          '&:hover::after': { bgcolor: 'action.hover' },
          '& .MuiIconButton-root': { p: 1, '@media (pointer: coarse)': { minWidth: 44, minHeight: 44 } },
          '& .phase-actions': { opacity: { xs: 1, md: 0.65 }, transition: 'opacity 150ms ease' },
          '&:hover .phase-actions, &:focus-within .phase-actions': { opacity: 1 },
          ...(!root && {
            '&::before': {
              content: '""', position: 'absolute', top: 0, height: '50%',
              left: 'calc(var(--axis) - var(--indent))',
              width: expandable ? 'max(3px, calc(var(--indent) - 11px))' : 'var(--indent)',
              borderLeft: 1, borderBottom: 1, borderColor: 'divider', borderBottomLeftRadius: 6,
            },
          }),
        }}
      >
        <Box
          component={expandable ? ButtonBase : 'div'}
          aria-expanded={expandable ? open : undefined}
          aria-label={expandable ? label : undefined}
          onClick={expandable ? () => setOpen(!open) : undefined}
          sx={{
            display: 'flex', alignItems: 'center', flex: 1, minWidth: 0, gap: { xs: 0.5, sm: 1.25 },
            minHeight: 44, py: 0.75, textAlign: 'left', justifyContent: 'flex-start',
            '&:focus-visible': { outline: '2px solid', outlineColor: 'secondary.main' },
          }}
        >
          <Box component="span" sx={{ width: 24, flexShrink: 0, display: 'grid', placeItems: 'center' }}>
            {expandable && (
              <ChevronRightIcon sx={{ transform: open ? 'rotate(90deg)' : 'none', transition: 'transform 150ms' }} />
            )}
          </Box>
          {root && (
            <Box component="span" sx={{
              bgcolor: 'primary.main', color: 'secondary.main', borderRadius: 2, minWidth: 28,
              lineHeight: '28px', textAlign: 'center', fontWeight: 800, fontSize: 14,
            }}>
              {phase.order}
            </Box>
          )}
          <Stack component="span" direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} gap={{ sm: 1.25 }} sx={{ minWidth: 0 }}>
            <Typography component="span" fontWeight={root ? 800 : childCount ? 700 : 500}
              fontSize={root ? 16 : 15} sx={{ overflowWrap: 'anywhere' }}>
              {phase.name}
            </Typography>
            {phase.type && (
              <Typography component="span" variant="caption" color="text.secondary"
                sx={{ bgcolor: { sm: 'action.hover' }, px: { sm: 1 }, borderRadius: 4 }}>
                {typeLabel}
              </Typography>
            )}
            {root && childCount > 0 && (
              <Typography component="span" variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
                {childCount} sous-phase{childCount > 1 ? 's' : ''}
              </Typography>
            )}
          </Stack>
        </Box>
        <Stack className="phase-actions" direction="row">
          <Tooltip title="Ajouter une sous-phase">
            <IconButton
              aria-label={`Ajouter une sous-phase à ${phase.name}`}
              onClick={() => actions.onAddChild(phase)}
              size="small"
            >
              <AddIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Modifier">
            <IconButton aria-label={`Editer ${phase.name}`} onClick={() => actions.onEdit(phase)} size="small">
              <EditOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Supprimer">
            <Box component="span" sx={{ display: 'inline-flex' }}>
              <DeleteButton ariaLabel={`Supprimer ${phase.name}`} onConfirm={() => actions.onDelete(phase)} />
            </Box>
          </Tooltip>
        </Stack>
      </Stack>

      {expandable && (
        <Collapse in={open} timeout="auto" unmountOnExit={!root}>
          <Box component="section" aria-label={`Organisation de ${phase.name}`}>
            {details && (
              <Box sx={{
                pl: { xs: 4, sm: 5.75 }, pr: 2, py: 1, color: 'text.secondary', overflowWrap: 'anywhere',
                '& p': { fontSize: 14 },
              }}>
                <MarkdownContent content={details} />
              </Box>
            )}
            {childCount > 0 && (
              <Box component="ul" aria-label={`Éléments de l'organisation de ${phase.name}`}
                sx={{ listStyle: 'none', m: 0, p: 0, pb: root ? 1 : 0 }}>
                {subPhases?.map((child) => (
                  <PhaseTreeItem key={child.phase.id} node={child} depth={depth + 1} {...actions} />
                ))}
              </Box>
            )}
          </Box>
        </Collapse>
      )}
    </Box>
  )
}

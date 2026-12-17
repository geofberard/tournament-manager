import { useId, type ReactNode } from 'react'
import { Box, FormControl, InputLabel, MenuItem, Select } from '@mui/material'
import type { SelectChangeEvent } from '@mui/material/Select'
import { usePhaseTree, type PhaseNode } from '../../hooks/usePhaseTree'
import type { Phase } from '../../services/phasesService'

const renderPhaseMenuItems = (
  nodes: PhaseNode[],
  isPhaseDisabled?: (phase: Phase) => boolean,
  depth = 0,
): ReactNode[] => nodes.flatMap((node) => {
  const disabled = isPhaseDisabled?.(node.phase)
  return [
    <MenuItem
      disabled={disabled}
      key={node.phase.id}
      sx={{ pl: 2 + depth * 3 }}
      value={node.phase.id}
    >
      {depth > 0 ? (
        <Box aria-hidden component="span" sx={{ color: 'text.disabled', mr: 1 }}>
          └
        </Box>
      ) : null}
      {node.phase.name}
    </MenuItem>,
    ...renderPhaseMenuItems(node.subPhases ?? [], isPhaseDisabled, depth + 1),
  ]
})

const findPhasePath = (nodes: PhaseNode[], phaseId: string): Phase[] => {
  for (const { phase, subPhases } of nodes) {
    if (phase.id === phaseId) return [phase]
    if (!subPhases) continue
    const path = findPhasePath(subPhases, phaseId)
    if (path.length) return [phase, ...path]
  }
  return []
}

type PhaseSelectProps = {
  allowEmpty?: boolean
  emptyLabel?: string
  disabled?: boolean
  isPhaseDisabled?: (phase: Phase) => boolean
  label?: string
  onChange: (phase?: Phase) => void
  value: string
  showPath?: boolean
  condensed?: boolean
  required?: boolean
}

export const PhaseSelect = ({
  allowEmpty = false,
  emptyLabel,
  disabled = false,
  showPath = false,
  condensed = false,
  required = false,
  isPhaseDisabled,
  label = 'Phase',
  onChange,
  value,
}: PhaseSelectProps) => {
  const { phaseTree } = usePhaseTree()
  const labelId = useId()
  const handleChange = (event: SelectChangeEvent) => {
    onChange(findPhasePath(phaseTree, event.target.value).at(-1))
  }
  const renderValue = (phaseId: string) => {
    if (!phaseId && allowEmpty) {
      return emptyLabel ?? ''
    }

    const path = findPhasePath(phaseTree, phaseId)
    if (!showPath || !path.length) return path.at(-1)?.name ?? phaseId
    return (
      <Box component="span" sx={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }}>
        {path.map((phase) => phase.name).join(' › ')}
      </Box>
    )
  }

  return (
    <FormControl
      disabled={disabled}
      fullWidth
      required={required}
      size={condensed ? 'small' : 'medium'}
      sx={condensed ? { minWidth: { sm: 220 } } : undefined}
    >
      <InputLabel id={labelId} shrink={allowEmpty || undefined}>{label}</InputLabel>
      <Select
        displayEmpty={allowEmpty}
        label={label}
        labelId={labelId}
        onChange={handleChange}
        renderValue={renderValue}
        value={value}
      >
        {allowEmpty ? <MenuItem value="">{emptyLabel ?? '-- Aucune --'}</MenuItem> : null}
        {renderPhaseMenuItems(phaseTree, isPhaseDisabled)}
      </Select>
    </FormControl>
  )
}

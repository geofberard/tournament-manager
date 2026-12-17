import { useState } from 'react'
import { Paper, Stack, Typography } from '@mui/material'
import type { PhaseNode } from '../../hooks/usePhaseTree'
import { AdminSearchField } from './AdminSearchField'
import { normalizeSearchValue } from './normalizeSearchValue'
import { PhaseTreeItem, type PhaseActions } from './PhaseTreeItem'

type PhaseTreeRootProps = PhaseActions & {
  nodes: PhaseNode[]
}

const searchPhases = (nodes: PhaseNode[], query: string) => {
  let total = 0
  let count = 0

  const visit = (branch: PhaseNode[]): PhaseNode[] => branch.flatMap((node) => {
    total++
    const matches = normalizeSearchValue(node.phase.name).includes(query)
    if (matches) count++
    const subPhases = visit(node.subPhases ?? [])
    if (matches) return [node]
    return subPhases.length ? [{ ...node, subPhases }] : []
  })

  const results = visit(nodes)
  return { results, count, total }
}

export const PhaseTreeRoot = ({ nodes, ...actions }: PhaseTreeRootProps) => {
  const [search, setSearch] = useState('')
  const query = normalizeSearchValue(search.trim())
  const { results, count, total } = searchPhases(nodes, query)

  return (
    <Stack spacing={2.25}>
      <AdminSearchField
        label="Rechercher une phase"
        value={search}
        onChange={setSearch}
        count={count}
        total={total}
      />
      {results.length === 0 ? (
        <Stack alignItems="center" spacing={0.5} sx={{ px: 2, py: 6, textAlign: 'center' }}>
          <Typography fontWeight={700}>Aucune phase trouvée</Typography>
          <Typography color="text.secondary" variant="body2">
            Essayez avec un autre nom ou effacez la recherche.
          </Typography>
        </Stack>
      ) : (
        <Stack spacing={1.5}>
          {results.map((node) => (
            <Paper key={node.phase.id} variant="outlined" sx={{ borderRadius: 3.5, overflow: 'hidden' }}>
              <PhaseTreeItem key={query} node={node} root defaultOpen={Boolean(query)} {...actions} />
            </Paper>
          ))}
        </Stack>
      )}
    </Stack>
  )
}

import { alpha, Alert, Box, Chip, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material'
import type { ContestantStats } from '../../services/statisticsService'

type RankingTableProps = {
  currentTeamId: string
  extended?: boolean
  errorMessage: string | null
  isLoading: boolean
  rankings: ContestantStats[]
}

export const RankingTable = ({
  currentTeamId,
  extended = false,
  errorMessage,
  isLoading,
  rankings,
}: RankingTableProps) => {
  const sortedRankings = [...rankings].sort(
    (first, second) => second.score - first.score || second.pointsDiff - first.pointsDiff,
  )

  if (errorMessage) {
    return <Alert severity="error">{errorMessage}</Alert>
  }

  if (!isLoading && rankings.length === 0) {
    return <Alert severity="info">Les résultats ne sont pas encore disponibles.</Alert>
  }

  return (
    <TableContainer component={Paper} variant="outlined">
      <Table
        size="small"
        sx={{
          '& .MuiTableCell-root': { px: { xs: 0.5, sm: 2 }, py: 1, fontVariantNumeric: 'tabular-nums' },
          '& .MuiTableCell-root:first-of-type': { width: { xs: 36, sm: 72 } },
          '& .MuiTableCell-root:nth-of-type(2)': { overflowWrap: 'anywhere', minWidth: 84 },
          '& .MuiTableCell-root:last-of-type': { pr: { xs: 1, sm: 2 } },
          '& .MuiTableRow-root.Mui-selected': { bgcolor: (theme) => alpha(theme.palette.secondary.main, 0.18) },
          '& .Mui-selected td': { fontWeight: 700 },
          '& .MuiTableCell-root.ranking-score': { fontWeight: 800 },
          '& .Mui-selected td:first-of-type': { boxShadow: (theme) => `inset 3px 0 ${theme.palette.secondary.main}` },
        }}
      >
        <TableHead>
          <TableRow>
            <TableCell align="center">
              #
            </TableCell>
            <TableCell>Équipe</TableCell>
            <TableCell align="center">J</TableCell>
            <TableCell align="center">G</TableCell>
            <TableCell align="center">N</TableCell>
            <TableCell align="center">D</TableCell>
            <TableCell align="center" className="ranking-score">Pts</TableCell>
            {extended ? <TableCell align="center">Marqués</TableCell> : null}
            {extended ? <TableCell align="center">Pris</TableCell> : null}
            {extended ? <TableCell align="center">Diff.</TableCell> : null}
          </TableRow>
        </TableHead>
        <TableBody>
          {sortedRankings.map((entry, index) => {
            const isSelected = entry.contestant.id === currentTeamId
            const rankingIndex = index + 1
            const isTop3 = rankingIndex <= 3
            let colorChip

            switch (rankingIndex) {
              case 1:
                colorChip = '#ffc107a6'
                break
              case 2:
                colorChip = '#9e9e9ea6'
                break
              case 3:
                colorChip = '#b57c59a6'
                break
              default:
                colorChip = 'default'
                break
            }

            return (
              <TableRow key={entry.contestant.id} selected={isSelected}>
                <TableCell align="center">
                  <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                    {isTop3 ?
                      <Chip size="small" sx={{ backgroundColor: colorChip }} label={rankingIndex} />
                      : <Typography variant="body2">{rankingIndex}</Typography>
                    }
                  </Box>
                </TableCell>
                <TableCell>{entry.contestant.name}</TableCell>
                <TableCell align="center">{entry.played}</TableCell>
                <TableCell align="center">{entry.won}</TableCell>
                <TableCell align="center">{entry.drawn}</TableCell>
                <TableCell align="center">{entry.lost}</TableCell>
                <TableCell align="center" className="ranking-score">{entry.score}</TableCell>
                {extended ? <TableCell align="center">{entry.pointsFor}</TableCell> : null}
                {extended ? <TableCell align="center">{entry.pointsAgainst}</TableCell> : null}
                {extended ? <TableCell align="center">{entry.pointsDiff}</TableCell> : null}
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </TableContainer>
  )
}

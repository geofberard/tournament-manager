import EditIcon from '@mui/icons-material/Edit'
import CloseIcon from '@mui/icons-material/Close'
import { createPortal } from 'react-dom'
import { Button, Tooltip, Typography } from '@mui/material'
import {
  ColumnsPanelTrigger,
  Toolbar,
  ToolbarButton,
  type GridToolbarProps,
  useGridRootProps,
} from '@mui/x-data-grid'
import { DeleteButton } from './DeleteButton'

declare module '@mui/x-data-grid' {
  interface ToolbarPropsOverrides {
    columnsContainer?: HTMLDivElement | null
    onBulkDelete: () => Promise<void>
    onBulkEdit: () => void
    onClearSelection: () => void
    selectedGameCount: number
  }
}

type AdminGamesTableToolbarProps = GridToolbarProps & {
  columnsContainer?: HTMLDivElement | null
  onBulkDelete: () => Promise<void>
  onBulkEdit: () => void
  onClearSelection: () => void
  selectedGameCount: number
}

export const AdminGamesTableToolbar = ({
  columnsContainer,
  onBulkDelete,
  onBulkEdit,
  selectedGameCount,
  onClearSelection,
}: AdminGamesTableToolbarProps) => {
  const hasSelection = selectedGameCount > 0
  const rootProps = useGridRootProps()

  return (
    <>
      {/* Keep the native trigger in the grid context while rendering it beside the filters. */}
      {columnsContainer && !rootProps.disableColumnSelector && createPortal(
        <ColumnsPanelTrigger
          aria-label="Colonnes"
          render={
            <Button size="small" sx={{ textTransform: 'none', gap: 1, minWidth: 40 }}>
              <rootProps.slots.columnSelectorIcon fontSize="small" />
              <Typography component="span" variant="body2" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                Colonnes
              </Typography>
            </Button>
          }
        />,
        columnsContainer,
      )}
      {hasSelection && (
        <Toolbar>
          <Typography variant="body2" fontWeight={600} sx={{ mr: 'auto' }}>
            {selectedGameCount} match{selectedGameCount > 1 ? 's sélectionnés' : ' sélectionné'}
          </Typography>
          <Tooltip title="Modifier les matchs sélectionnés">
            <ToolbarButton
              aria-label="Modifier les matchs sélectionnés"
              onClick={onBulkEdit}
              size="small"
            >
              <EditIcon fontSize="small" />
            </ToolbarButton>
          </Tooltip>
          <DeleteButton onConfirm={onBulkDelete} />
          <ToolbarButton aria-label="Effacer la sélection" onClick={onClearSelection}>
            <CloseIcon fontSize="small" />
          </ToolbarButton>
        </Toolbar>
      )}
    </>
  )
}

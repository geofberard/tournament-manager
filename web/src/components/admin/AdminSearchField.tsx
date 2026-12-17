import CloseIcon from '@mui/icons-material/Close'
import SearchIcon from '@mui/icons-material/Search'
import { IconButton, InputAdornment, TextField, Typography } from '@mui/material'

type AdminSearchFieldProps = {
  label: string
  value: string
  onChange: (value: string) => void
  count: number
  total: number
}

export const AdminSearchField = ({ label, value, onChange, count, total }: AdminSearchFieldProps) => (
  <TextField
    fullWidth
    hiddenLabel
    onChange={(event) => onChange(event.target.value)}
    placeholder={`${label}…`}
    size="small"
    slotProps={{ htmlInput: { 'aria-label': label } }}
    value={value}
    InputProps={{
      startAdornment: (
        <InputAdornment position="start">
          <SearchIcon color="action" fontSize="small" />
        </InputAdornment>
      ),
      endAdornment: value ? (
        <InputAdornment position="end">
          <Typography variant="caption" role="status" sx={{ mr: 1, whiteSpace: 'nowrap' }}>
            {count} / {total}
          </Typography>
          <IconButton
            aria-label="Effacer la recherche"
            edge="end"
            onClick={() => onChange('')}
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
)

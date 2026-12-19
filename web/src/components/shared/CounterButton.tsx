import { Button } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import RemoveIcon from '@mui/icons-material/Remove'

type CounterButtonProps = {
  action: 'add' | 'remove'
  label: string
  disabled?: boolean
  onClick: () => void
}

export const CounterButton = ({ action, label, disabled, onClick }: CounterButtonProps) => {
  const isAdd = action === 'add'

  return (
    <Button
      disabled={disabled}
      onClick={onClick}
      aria-label={label}
      sx={{
        minWidth: 44,
        minHeight: 44,
        p: 0,
        borderRadius: 2,
        '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'secondary.dark', outlineOffset: -2 },
      }}
    >
      {isAdd ? <AddIcon /> : <RemoveIcon />}
    </Button>
  )
}

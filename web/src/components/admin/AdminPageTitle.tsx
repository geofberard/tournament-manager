import type { ReactNode } from 'react'
import { alpha, Box, Chip, Stack, Typography } from '@mui/material'

type AdminPageTitleProps = {
  title: string
  icon?: ReactNode
  count?: number
  actions?: ReactNode
}

export const AdminPageTitle = ({ title, icon, count, actions }: AdminPageTitleProps) => (
  <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={{ xs: 1, sm: 1.5 }}>
    <Stack direction="row" alignItems="center" gap={{ xs: 0.75, sm: 1.25 }}>
      {icon && (
        <Box
          aria-hidden="true"
          sx={(theme) => ({
            display: 'grid',
            placeItems: 'center',
            width: { xs: 36, sm: 44 },
            aspectRatio: '1',
            borderRadius: 3,
            bgcolor: alpha(theme.palette.secondary.main, 0.2),
            color: 'primary.main',
            '& .MuiSvgIcon-root': { fontSize: { xs: 24, sm: 28 } },
          })}
        >
          {icon}
        </Box>
      )}
      <Typography variant="h1" sx={{ fontSize: { xs: 24, sm: 30 }, fontWeight: 800, letterSpacing: '-0.03em' }}>
        {title}
      </Typography>
      {count != null && (
        <Chip label={count} sx={{ height: 28, bgcolor: 'action.hover', color: 'text.secondary', fontWeight: 700 }} />
      )}
    </Stack>
    {actions && <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap">{actions}</Stack>}
  </Stack>
)

import { alpha, Box, Button, IconButton, Stack, Tooltip, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import type { AppRoute } from '../../app/routes'

export type NavigationMenuProps = {
  actionIcon?: React.ReactNode
  actionLabel: string
  currentPath: string
  headerAction?: React.ReactNode
  logoAlt?: string
  logoLink?: { to: string; label: string }
  logoSrc?: string
  onActionClick: () => void
  onNavigate: (path: string) => void
  pages: AppRoute[]
  subtitle?: string
  title: string
}

export const NavigationMenu = ({
  actionIcon,
  actionLabel,
  currentPath,
  headerAction,
  logoAlt,
  logoLink,
  logoSrc,
  onActionClick,
  onNavigate,
  pages,
  subtitle,
  title,
}: NavigationMenuProps) => {
  const logo = logoSrc && (
    <Box component="img" src={logoSrc} alt={logoAlt ?? ''} sx={{ display: 'block', width: { xs: 40, md: 50 } }} />
  )

  const identity = (
    <Stack
      direction="row"
      gap={1}
      alignItems="center"
      minWidth={0}
      sx={{ '@media (max-width: 359px)': { gap: 0.5 } }}
    >
      {logo && logoLink ? (
        <Box
          component={RouterLink}
          to={logoLink.to}
          aria-label={logoLink.label}
          sx={{
            display: 'grid',
            placeItems: 'center',
            minWidth: 44,
            minHeight: 44,
            flexShrink: 0,
            borderRadius: 1.5,
            '&:focus-visible': { outline: '2px solid white', outlineOffset: 2 },
          }}
        >
          {logo}
        </Box>
      ) : logo}
      <Box minWidth={0}>
        <Typography noWrap sx={{ fontSize: { xs: 16, md: 18 }, fontWeight: 800, letterSpacing: '-0.03em' }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography noWrap title={subtitle} sx={{ color: 'secondary.main', fontSize: 13, fontWeight: 600 }}>
            {subtitle}
          </Typography>
        )}
      </Box>
    </Stack>
  )

  const navigation = pages.map(({ path, label, icon: Icon }) => {
    const active = path === currentPath

    return (
      <Button
        key={path}
        aria-current={active ? 'page' : undefined}
        startIcon={Icon && <Icon />}
        onClick={() => onNavigate(path)}
        sx={(theme) => ({
          justifyContent: 'flex-start',
          borderRadius: 3,
          minHeight: 40,
          px: { md: 1.25, lg: 1.75 },
          fontWeight: 700,
          textTransform: 'none',
          color: active ? 'secondary.contrastText' : alpha(theme.palette.common.white, 0.8),
          bgcolor: active ? 'secondary.main' : 'transparent',
          '&:hover': { bgcolor: active ? 'secondary.light' : alpha(theme.palette.common.white, 0.12) },
          '&.Mui-focusVisible': { outline: '2px solid white', outlineOffset: 2 },
        })}
      >
        {label}
      </Button>
    )
  })

  return (
    <Stack
      direction="row"
      alignItems="center"
      justifyContent="space-between"
      gap={{ xs: 1, md: 2 }}
      sx={{
        px: { xs: 2, md: 3 },
        py: 1.5,
        '@media (max-width: 359px)': { px: 1, gap: 0.5 },
      }}
    >
      {identity}
      {pages.length > 0 && (
        <Stack
          component="nav"
          aria-label={title}
          direction="row"
          gap={0.5}
          sx={{ flexShrink: 0 }}
        >
          {navigation}
        </Stack>
      )}
      <Stack
        direction="row"
        alignItems="center"
        gap={0.5}
        flexShrink={0}
        sx={{ '@media (max-width: 359px)': { gap: 0 } }}
      >
        {headerAction}
        {actionIcon ? (
          <Tooltip title={actionLabel} arrow>
            <IconButton
              aria-label={actionLabel}
              onClick={onActionClick}
              sx={{
                width: 44,
                height: 44,
                flexShrink: 0,
                color: 'rgba(255,255,255,0.8)',
                '& .MuiSvgIcon-root': { fontSize: 20 },
                '&:hover, &.Mui-focusVisible': { bgcolor: 'rgba(255,255,255,0.12)', color: 'white' },
              }}
            >
              {actionIcon}
            </IconButton>
          </Tooltip>
        ) : (
          <Button color="inherit" onClick={onActionClick} sx={{ textTransform: 'none' }}>
            {actionLabel}
          </Button>
        )}
      </Stack>
    </Stack>
  )
}

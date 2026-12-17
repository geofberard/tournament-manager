import { useState } from 'react'
import MenuIcon from '@mui/icons-material/Menu'
import { alpha, Box, Button, Drawer, IconButton, Stack, Tooltip, Typography } from '@mui/material'
import type { AppRoute } from '../../app/routes'

type NavigationMenuProps = {
  actionIcon?: React.ReactNode
  actionLabel: string
  currentPath: string
  logoAlt?: string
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
  logoAlt,
  logoSrc,
  onActionClick,
  onNavigate,
  pages,
  subtitle,
  title,
}: NavigationMenuProps) => {
  const [isMobileMenuOpen, setMobileMenuOpen] = useState(false)
  const closeMobileMenu = () => setMobileMenuOpen(false)

  const identity = (
    <Stack direction="row" gap={1} alignItems="center" minWidth={0}>
      {logoSrc && (
        <Box component="img" src={logoSrc} alt={logoAlt ?? ''} sx={{ width: { xs: 40, md: 50 } }} />
      )}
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
        onClick={() => {
          onNavigate(path)
          closeMobileMenu()
        }}
        sx={(theme) => ({
          justifyContent: 'flex-start',
          borderRadius: 3,
          minHeight: { xs: 46, md: 40 },
          px: { xs: 2, md: 1.25, lg: 1.75 },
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
    <>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        gap={{ xs: 1, md: 2 }}
        sx={{ px: { xs: 2, md: 3 }, py: 1.5 }}
      >
        <IconButton
          aria-label="Ouvrir le menu"
          aria-expanded={isMobileMenuOpen}
          onClick={() => setMobileMenuOpen(true)}
          color="inherit"
          sx={{ display: { md: 'none' }, width: 44, height: 44 }}
        >
          <MenuIcon />
        </IconButton>
        {identity}
        <Stack
          component="nav"
          aria-label={title}
          direction="row"
          gap={0.5}
          sx={{ display: { xs: 'none', md: 'flex' }, flexShrink: 0 }}
        >
          {navigation}
        </Stack>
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

      <Drawer anchor="left" open={isMobileMenuOpen} onClose={closeMobileMenu}>
        <Stack sx={{ width: 280, minHeight: '100%', p: 2, gap: 3, bgcolor: 'primary.dark', color: 'primary.contrastText' }}>
          {identity}
          <Stack component="nav" aria-label={title} gap={0.75}>
            {navigation}
          </Stack>
          <Button
            color="inherit"
            onClick={() => {
              closeMobileMenu()
              onActionClick()
            }}
            startIcon={actionIcon}
            sx={{ mt: 'auto', textTransform: 'none', minHeight: 44 }}
          >
            {actionLabel}
          </Button>
        </Stack>
      </Drawer>
    </>
  )
}

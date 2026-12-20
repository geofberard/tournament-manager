import { BottomNavigation, BottomNavigationAction, Box, Paper } from '@mui/material'
import type { AppRoute } from '../../app/routes'

type FloatingNavigationProps = {
  currentPath: string
  label: string
  onNavigate: (path: string) => void
  pages: AppRoute[]
}

export const FloatingNavigation = ({ currentPath, label, onNavigate, pages }: FloatingNavigationProps) => {
  const compact = pages.length > 4
  const tabRadius = compact ? '18px' : 999
  const compactLabelSize = pages.length > 5 ? 'clamp(9px, 2.75vw, 12px)' : 'clamp(10px, 2.9vw, 12px)'
  const currentTabIndex = pages.findIndex((tab) => tab.path === currentPath)

  return (
    <Paper
      elevation={8}
      sx={{
        position: 'fixed',
        zIndex: 10,
        bottom: 'calc(12px + env(safe-area-inset-bottom))',
        left: compact ? 6 : 12,
        right: compact ? 6 : 12,
        mx: 'auto',
        maxWidth: { xs: 520, md: 760 },
        borderRadius: compact ? '24px' : 999,
        overflow: 'hidden',
        p: 0.75,
      }}
    >
      <Box sx={{ position: 'relative' }}>
        <Box
          aria-hidden
          data-testid="active-tab-indicator"
          sx={(theme) => ({
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: 0,
            visibility: currentTabIndex < 0 ? 'hidden' : 'visible',
            width: `${100 / pages.length}%`,
            borderRadius: tabRadius,
            bgcolor: 'primary.main',
            transform: `translateX(${currentTabIndex * 100}%)`,
            transition: theme.transitions.create('transform', {
              duration: 350,
              easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
            }),
            '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
          })}
        />
        <BottomNavigation
          showLabels
          value={currentPath}
          onChange={(_event, path: string) => onNavigate(path)}
          component="nav"
          aria-label={label}
          sx={{ position: 'relative', height: { xs: 60, md: 72 }, bgcolor: 'transparent' }}
        >
          {pages.map(({ path, label, icon: Icon }) => (
            <BottomNavigationAction
              key={path}
              value={path}
              label={label}
              aria-current={path === currentPath ? 'page' : undefined}
              icon={Icon && <Icon />}
              sx={(theme) => ({
                minWidth: 0,
                maxWidth: 'none',
                borderRadius: tabRadius,
                color: 'text.secondary',
                transition: theme.transitions.create('color', { duration: 350 }),
                '& .MuiSvgIcon-root': { transition: theme.transitions.create('color', { duration: 350 }) },
                '& .MuiBottomNavigationAction-label, & .MuiBottomNavigationAction-label.Mui-selected': {
                  letterSpacing: compact ? '-0.035em' : undefined,
                  fontSize: compact ? compactLabelSize : 12,
                  fontWeight: 600,
                },
                '&.Mui-selected': { color: 'primary.contrastText' },
                '&.Mui-selected .MuiSvgIcon-root': { color: 'secondary.main' },
                [theme.breakpoints.up('md')]: {
                  '& .MuiSvgIcon-root': { fontSize: 30 },
                  '& .MuiBottomNavigationAction-label, & .MuiBottomNavigationAction-label.Mui-selected': { fontSize: 15 },
                },
              })}
            />
          ))}
        </BottomNavigation>
      </Box>
    </Paper>
  )
}

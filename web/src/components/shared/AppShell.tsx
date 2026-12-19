import { Box, useMediaQuery, useTheme } from '@mui/material'
import { FloatingNavigation } from './FloatingNavigation'
import { NavigationMenu, type NavigationMenuProps } from './NavigationMenu'
import type { AppRoute } from '../../app/routes'

type AppShellProps = {
  actionIcon?: React.ReactNode
  actionLabel: string
  backgroundColor?: string
  children: React.ReactNode
  currentPath: string
  headerAction?: NavigationMenuProps['headerAction']
  logoAlt?: string
  logoLink?: NavigationMenuProps['logoLink']
  logoSrc?: string
  onActionClick: () => void
  onNavigate: (path: string) => void
  pages: AppRoute[]
  subtitle?: string
  title: string
}

export const AppShell = ({
  actionIcon,
  actionLabel,
  backgroundColor = 'background.default',
  children,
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
}: AppShellProps) => {
  const theme = useTheme()
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'))
  const contentMaxWidth = 1200

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor }}>
      <Box
        component="header"
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 1100,
          backgroundColor: 'primary.dark',
          color: 'primary.contrastText',
          boxShadow: '0 3px 12px rgba(0, 0, 0, 0.14)',
        }}
      >
        <Box sx={{ maxWidth: contentMaxWidth, mx: 'auto', width: '100%' }}>
          <NavigationMenu
            title={title}
            subtitle={subtitle}
            pages={isDesktop ? pages : []}
            currentPath={currentPath}
            headerAction={headerAction}
            onNavigate={onNavigate}
            actionIcon={actionIcon}
            actionLabel={actionLabel}
            onActionClick={onActionClick}
            logoSrc={logoSrc}
            logoAlt={logoAlt}
            logoLink={logoLink}
          />
        </Box>
      </Box>

      <Box
        component="main"
        sx={{
          maxWidth: contentMaxWidth,
          mx: 'auto',
          width: '100%',
          px: { xs: 2, md: 3 },
          pt: { xs: 2, md: 3 },
          pb: { xs: 'calc(104px + env(safe-area-inset-bottom))', md: 3 },
        }}
      >
        {children}
      </Box>
      {!isDesktop && (
        <FloatingNavigation label={title} pages={pages} currentPath={currentPath} onNavigate={onNavigate} />
      )}
    </Box>
  )
}

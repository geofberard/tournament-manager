import './LoginLayout.css'
import type { ReactNode } from 'react'
import { Box } from '@mui/material'
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined'
import SportsVolleyballIcon from '@mui/icons-material/SportsVolleyball'
import scufLogo from '../../assets/scuf-logo.svg'
import poster from '../../assets/volley-poster.svg'

type LoginLayoutProps = {
  variant: 'team' | 'admin'
  children: ReactNode
}

const LoginBanner = () => (
  <Box
    component="header"
    sx={{
      position: 'relative',
      overflow: 'hidden',
      bgcolor: '#121212',
      color: '#faf6e9',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      alignItems: { xs: 'flex-start', md: 'center' },
      height: { xs: 'clamp(176px, 42svh, 420px)', md: 'auto' },
      minHeight: { md: 570 },
      pt: { xs: 2, md: '4vh' },
      pb: { xs: 6, md: '4vh' },
      pl: { xs: '6vw', md: 0 },
    }}
  >
    <Box component="img" src={scufLogo} alt="SCUF"
      sx={{ width: { xs: 'clamp(48px, 10svh, 84px)', md: 86 }, mixBlendMode: 'screen' }} />
    <Box component="img" src={poster} alt=""
      sx={{
        position: 'absolute',
        width: { xs: 'min(76%, clamp(185px, 44svh, 450px))', md: '100%' },
        height: { xs: '86%', md: '65%' },
        right: { xs: '-3%', md: 0 },
        top: { xs: 0, md: '17%' },
        objectFit: 'contain',
        maskImage: { xs: 'linear-gradient(70deg, transparent 12%, #0004 32%, black 48%)', md: 'none' },
      }} />
    <Box sx={{
      fontWeight: 900,
      letterSpacing: '-0.06em',
      fontSize: { xs: 'min(8.15vw, 6svh)', md: 'min(5.35vw, 8vh)' },
      textShadow: { xs: '0 1px 5px #121212, 0 0 2px #121212', md: 'none' },
      textTransform: 'uppercase',
      transform: 'skew(-8deg)',
      lineHeight: 0.98,
    }}>
      <Box component="span" sx={{ display: { xs: 'block', md: 'inline' } }}>Tournois</Box>{' '}
      <Box component="span" sx={{
        color: '#efbf54',
        display: { xs: 'block', md: 'inline' },
        fontSize: { xs: '1.75em', md: '1em' },
      }}>SCUF</Box>
    </Box>
  </Box>
)

const LoginHeader = ({ variant }: Pick<LoginLayoutProps, 'variant'>) => {
  const admin = variant === 'admin'
  const Icon = admin ? ShieldOutlinedIcon : SportsVolleyballIcon

  return (
    <Box sx={{ mb: admin ? 3 : 1.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 800, letterSpacing: 2, fontSize: 13 }}>
        <Icon sx={{ color: '#bd8616' }} />
        {admin ? 'ORGANISATION' : 'SCUF VOLLEY'}
      </Box>
      <Box
        component="h1"
        sx={{
          m: 0, mt: admin ? 1.5 : 2,
          fontSize: admin ? 'clamp(1.7rem, 8.6vw, 2.8rem)' : 'clamp(2rem, 10.5vw, 3.5rem)',
          fontWeight: 800, letterSpacing: '-0.055em', lineHeight: 1.15,
        }}
      >
        {admin ? 'Connexion admin' : 'Espace équipe'}<Box component="span" sx={{ color: '#efb83f' }}>.</Box>
      </Box>
    </Box>
  )
}

export const LoginLayout = ({ variant, children }: LoginLayoutProps) => (
  <Box
    component="main"
    className="login-layout"
    sx={{
      minHeight: '100svh',
      display: 'grid',
      gridTemplateColumns: { md: '1fr 1fr' },
      gridTemplateRows: { xs: 'auto 1fr', md: '1fr' },
      '& .login-action': {
        bgcolor: '#161616', color: 'white', borderRadius: 3, minHeight: 64,
        font: 'inherit', fontWeight: 700, textTransform: 'none',
        '&:hover': { bgcolor: '#303030' },
        '&.Mui-disabled': { bgcolor: 'action.disabledBackground', color: 'text.disabled' },
        '& .MuiSelect-icon, & .MuiButton-endIcon, & .login-chevron': { color: '#efbf54' },
        '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#efbf54' },
      },
    }}
  >
    <LoginBanner />
    <Box
      sx={{
        display: 'grid',
        justifyItems: 'center',
        alignItems: { xs: 'start', md: 'center' },
        bgcolor: 'white',
        position: 'relative',
        mt: { xs: -3, md: 0 },
        borderRadius: { xs: '24px 24px 0 0', md: 0 },
        px: '6vw',
        py: { xs: 'clamp(24px, 5svh, 52px)', md: 5 },
      }}
    >
      <Box sx={{ width: '100%', maxWidth: 450, minWidth: 0 }}>
        <LoginHeader variant={variant} />
        {children}
      </Box>
    </Box>
  </Box>
)

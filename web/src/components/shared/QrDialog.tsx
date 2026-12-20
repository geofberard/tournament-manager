import { useEffect, useEffectEvent, useId, type ReactNode } from 'react'
import { Box, Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material'

const QR_DISPLAY_DURATION = 30_000

export type QrDialogProps = {
  open: boolean
  onClose: () => void
  title: string
  description: string
  imageSrc: string
  imageAlt: string
  centerLogoSrc?: string
  children?: ReactNode
}

export const QrDialog = ({
  open,
  onClose,
  title,
  description,
  imageSrc,
  imageAlt,
  centerLogoSrc,
  children,
}: QrDialogProps) => {
  const titleId = useId()
  const descriptionId = useId()
  const closeAfterTimeout = useEffectEvent(onClose)

  useEffect(() => {
    if (!open) return undefined

    const timeout = window.setTimeout(() => closeAfterTimeout(), QR_DISPLAY_DURATION)
    return () => window.clearTimeout(timeout)
  }, [open])

  return (
    <Dialog
      open={open}
      onClose={onClose}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      fullWidth
      maxWidth="xs"
    >
      <DialogTitle id={titleId} sx={{ textAlign: 'center' }}>{title}</DialogTitle>
      <DialogContent sx={{ textAlign: 'center' }}>
        <DialogContentText id={descriptionId}>
          {description}
        </DialogContentText>
        <Box
          sx={{
            position: 'relative',
            width: 'min(100%, 400px, max(180px, calc(100dvh - 280px)))',
            mx: 'auto',
            mt: 1,
          }}
        >
          <Box
            component="img"
            src={imageSrc}
            alt={imageAlt}
            width={450}
            height={450}
            sx={{ display: 'block', width: '100%', height: 'auto' }}
          />
          {centerLogoSrc && (
            <Box
              sx={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                width: '20%',
                height: '22.22%',
                display: 'grid',
                placeItems: 'center',
                bgcolor: 'common.white',
              }}
            >
              <Box component="img" src={centerLogoSrc} alt="" sx={{ display: 'block', width: '78%', borderRadius: '16%' }} />
            </Box>
          )}
        </Box>
        {children}
      </DialogContent>
      <DialogActions sx={{ justifyContent: 'center' }}>
        <Button onClick={onClose} sx={{ minHeight: 44 }}>Fermer</Button>
      </DialogActions>
    </Dialog>
  )
}

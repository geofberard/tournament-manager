import { Link, Typography } from '@mui/material'
import instagramQrCode from '../../assets/instagram-qrcode.jpg'
import { INSTAGRAM_HANDLE, INSTAGRAM_PROFILE_URL } from '../../app/instagram'
import { QrDialog, type QrDialogProps } from '../shared/QrDialog'

type InstagramQrDialogProps = Pick<QrDialogProps, 'open' | 'onClose'> & {
  isKioskMode: boolean
}

export const InstagramQrDialog = ({ open, onClose, isKioskMode }: InstagramQrDialogProps) => (
  <QrDialog
    open={open}
    onClose={onClose}
    title="Suivez le SCUF Volley sur Instagram"
    description="Scannez le QR code avec votre téléphone."
    imageSrc={instagramQrCode}
    imageAlt="QR code Instagram du SCUF Volley"
  >
    {isKioskMode ? (
      <Typography fontWeight={700}>{INSTAGRAM_HANDLE}</Typography>
    ) : (
      <Link href={INSTAGRAM_PROFILE_URL} target="_blank" rel="noopener noreferrer" fontWeight={700}>
        {INSTAGRAM_HANDLE}
      </Link>
    )}
  </QrDialog>
)

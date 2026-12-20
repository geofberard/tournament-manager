import scufLogo from '../../assets/scuf-logo.svg'
import tournamentQrCode from '../../assets/qrcode.png?inline'
import { QrDialog, type QrDialogProps } from '../shared/QrDialog'

type TournamentQrDialogProps = Pick<QrDialogProps, 'open' | 'onClose'>

export const TournamentQrDialog = ({ open, onClose }: TournamentQrDialogProps) => (
  <QrDialog
    open={open}
    onClose={onClose}
    title="Partager le tournoi"
    description="Scannez ce QR code pour suivre le tournoi sur votre téléphone."
    imageSrc={tournamentQrCode}
    imageAlt="QR Code du tournoi"
    centerLogoSrc={scufLogo}
  />
)

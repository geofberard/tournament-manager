import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import tournamentQrCode from '../../assets/qrcode.png?inline'
import scufLogo from '../../assets/scuf-logo.svg'
import { TournamentQrDialog } from './TournamentQrDialog'

afterEach(cleanup)

it('renders the supplied tournament QR code with the SCUF crest', () => {
  render(<TournamentQrDialog open onClose={vi.fn()} />)

  const dialog = screen.getByRole('dialog', { name: 'Partager le tournoi' })
  expect(screen.getByRole('img', { name: 'QR Code du tournoi' })).toHaveAttribute('src', tournamentQrCode)
  expect(dialog.querySelector('img[alt=""]')).toHaveAttribute('src', scufLogo)
})

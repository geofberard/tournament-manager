import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { INSTAGRAM_HANDLE, INSTAGRAM_PROFILE_URL } from '../../app/instagram'
import { InstagramQrDialog } from './InstagramQrDialog'

afterEach(cleanup)

it('links to the Instagram profile outside kiosk mode', () => {
  render(<InstagramQrDialog open onClose={vi.fn()} isKioskMode={false} />)

  expect(screen.getByRole('link', { name: INSTAGRAM_HANDLE })).toHaveAttribute('href', INSTAGRAM_PROFILE_URL)
})

it('shows the Instagram handle as text in kiosk mode', () => {
  render(<InstagramQrDialog open onClose={vi.fn()} isKioskMode />)

  expect(screen.getByText(INSTAGRAM_HANDLE)).toBeVisible()
  expect(screen.queryByRole('link')).not.toBeInTheDocument()
})

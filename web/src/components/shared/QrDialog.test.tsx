import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { QrDialog } from './QrDialog'

const qrContent = {
  title: 'Partager',
  description: 'Scannez ce code.',
  imageSrc: '/example.png',
  imageAlt: 'QR code de partage',
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

it('closes 30 seconds after opening even when the visitor interacts with the QR code or the caller rerenders', () => {
  vi.useFakeTimers()
  const onClose = vi.fn()
  const { rerender } = render(<QrDialog {...qrContent} open onClose={onClose} />)

  act(() => vi.advanceTimersByTime(29_000))
  fireEvent.pointerDown(screen.getByRole('img', { name: qrContent.imageAlt }))
  const nextOnClose = vi.fn()
  rerender(<QrDialog {...qrContent} open onClose={nextOnClose} />)
  expect(nextOnClose).not.toHaveBeenCalled()

  act(() => vi.advanceTimersByTime(1000))
  expect(nextOnClose).toHaveBeenCalledTimes(1)
  expect(onClose).not.toHaveBeenCalled()
})

it('cancels the timer on manual close and starts a fresh one on reopening', () => {
  vi.useFakeTimers()
  const onClose = vi.fn()
  const { rerender } = render(<QrDialog {...qrContent} open onClose={onClose} />)

  act(() => vi.advanceTimersByTime(20_000))
  fireEvent.click(screen.getByRole('button', { name: 'Fermer' }))
  rerender(<QrDialog {...qrContent} open={false} onClose={onClose} />)
  act(() => vi.advanceTimersByTime(500))
  rerender(<QrDialog {...qrContent} open onClose={onClose} />)

  act(() => vi.advanceTimersByTime(29_000))
  expect(onClose).toHaveBeenCalledTimes(1)

  act(() => vi.advanceTimersByTime(1000))
  expect(onClose).toHaveBeenCalledTimes(2)
})

import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockScreenWidth } from '../../test/publicFixtures'
import { CourtMap } from './CourtMap'

describe('CourtMap', () => {
  const matchMedia = window.matchMedia
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    window.matchMedia = matchMedia
  })

  it.each([
    { desktop: true, image: 'isometric', order: 'de gauche à droite' },
    { desktop: false, image: 'flat', order: 'de haut en bas' },
  ])('should show the $image map with courts in order', ({ desktop, image, order }) => {
    mockScreenWidth(desktop)
    render(<CourtMap />)
    const map = screen.getByRole('img', { name: 'Plan des terrains' })
    expect(map).toHaveTextContent('1234')
    expect(map).toHaveAccessibleDescription(expect.stringContaining(order))
    expect(map.querySelector('img')).toHaveAttribute('src', expect.stringContaining(`charles-milde-${image}.png`))
    expect(map.classList.contains('court-map--vertical')).toBe(!desktop)
  })

  it('switches image and orientation together and ignores stale loads', async () => {
    const media = Object.assign(new EventTarget(), { matches: true })
    vi.stubGlobal('matchMedia', () => media)
    const resize = (desktop: boolean) => act(() => {
      media.matches = desktop
      media.dispatchEvent(new Event('change'))
    })
    let finish!: () => void
    vi.stubGlobal('Image', class {
      decode() {
        return new Promise<void>(resolve => { finish = resolve })
      }
    })

    render(<CourtMap />)
    const map = screen.getByRole('img', { name: 'Plan des terrains' })
    resize(false)
    expect(map).not.toHaveClass('court-map--vertical')
    expect(map.querySelector('img')?.src).toContain('isometric.png')

    resize(true)
    await act(async () => finish())
    expect(map).not.toHaveClass('court-map--vertical')

    resize(false)
    await act(async () => finish())
    expect(map).toHaveClass('court-map--vertical')
    expect(map.querySelector('img')?.src).toContain('flat.png')
  })
})

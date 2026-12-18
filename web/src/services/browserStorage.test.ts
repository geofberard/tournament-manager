import { afterEach, describe, expect, it, vi } from 'vitest'
import { readBrowserStorage, removeBrowserStorage, writeBrowserStorage } from './browserStorage'

describe('browserStorage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    window.localStorage.clear()
  })

  it('should restore false as a saved value and fall back after removal', () => {
    writeBrowserStorage('preference', false)
    expect(readBrowserStorage<boolean>('preference', true)).toBe(false)

    removeBrowserStorage('preference')
    expect(readBrowserStorage('preference', true)).toBe(true)
  })

  it('should use the fallback when the saved value is malformed', () => {
    window.localStorage.setItem('preference', '{')

    expect(readBrowserStorage('preference', false)).toBe(false)
  })

  it('should allow the caller to validate saved JSON', () => {
    writeBrowserStorage('preference', 'true')

    expect(readBrowserStorage('preference', false, (value) => value === true)).toBe(false)
  })

  it('should allow the app to keep running when browser storage is blocked', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Storage blocked', 'SecurityError')
    })

    expect(readBrowserStorage('preference', false)).toBe(false)
    expect(() => writeBrowserStorage('preference', true)).not.toThrow()
    expect(() => removeBrowserStorage('preference')).not.toThrow()
  })
})

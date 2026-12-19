import { expect, it } from 'vitest'
import { INSTAGRAM_HANDLE, INSTAGRAM_PROFILE_URL } from './instagram'

it('links directly to the displayed Instagram account', () => {
  const account = INSTAGRAM_HANDLE.slice(1)
  expect(INSTAGRAM_HANDLE).toMatch(/^@[a-z0-9._]+$/)
  expect(INSTAGRAM_PROFILE_URL).toBe(`https://www.instagram.com/${account}/`)
})

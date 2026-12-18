import { readBrowserStorage, removeBrowserStorage, writeBrowserStorage } from './browserStorage'
import type { Team } from './teamsService'

const CURRENT_TEAM_KEY = 'team'
const CURRENT_TEAM_LIFETIME_DAYS = 10

const readCookie = (key: string): string | null => {
  const prefix = `${key}=`
  const cookies = decodeURIComponent(document.cookie).split(';')

  for (const rawCookie of cookies) {
    const cookie = rawCookie.trim()
    if (cookie.startsWith(prefix)) {
      return cookie.slice(prefix.length)
    }
  }

  return null
}

const writeCookie = (key: string, value: string | null, lifetimeInDays: number) => {
  const expiresAt = new Date()
  expiresAt.setTime(expiresAt.getTime() + lifetimeInDays * 24 * 60 * 60 * 1000)

  document.cookie = `${key}=${value ?? ''};expires=${expiresAt.toUTCString()};path=/`
}

const parseTeam = (value: string | null): Team | null => {
  if (!value) {
    return null
  }

  try {
    return JSON.parse(value) as Team
  } catch {
    return null
  }
}

export const getCurrentTeam = (): Team | null => {
  const storedTeam = readBrowserStorage<Team | null>(CURRENT_TEAM_KEY, null)
  if (storedTeam) {
    return storedTeam
  }

  const cookieTeam = parseTeam(readCookie(CURRENT_TEAM_KEY))
  if (cookieTeam) {
    writeBrowserStorage(CURRENT_TEAM_KEY, cookieTeam)
  }

  return cookieTeam
}

export const setCurrentTeam = (team: Team) => {
  writeBrowserStorage(CURRENT_TEAM_KEY, team)
  writeCookie(CURRENT_TEAM_KEY, JSON.stringify(team), CURRENT_TEAM_LIFETIME_DAYS)
}

export const clearCurrentTeam = () => {
  removeBrowserStorage(CURRENT_TEAM_KEY)
  writeCookie(CURRENT_TEAM_KEY, null, -1)
}

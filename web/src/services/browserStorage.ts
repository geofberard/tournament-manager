export function readBrowserStorage<T>(key: string, fallback: T, decode?: (value: unknown) => T): T {
  try {
    const storedValue = window.localStorage.getItem(key)
    if (storedValue === null) return fallback

    const value: unknown = JSON.parse(storedValue)
    return decode ? decode(value) : value as T
  } catch {
    return fallback
  }
}

export function writeBrowserStorage(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Keep using the current state when browser storage is unavailable or full.
  }
}

export function removeBrowserStorage(key: string): void {
  try {
    window.localStorage.removeItem(key)
  } catch {
    // The caller can still clear its in-memory state.
  }
}

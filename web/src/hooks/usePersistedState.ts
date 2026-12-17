import { useEffect, useState } from 'react'

export function usePersistedState<T>(key: string, initialValue: T, decode?: (value: unknown) => T) {
  const [state, setState] = useState<T>(() => {
    try {
      const storedValue = localStorage.getItem(key)
      if (storedValue === null) return initialValue
      const value = JSON.parse(storedValue)
      return decode ? decode(value) : value
    } catch {
      return initialValue
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state))
    } catch {
      // Keep the in-memory state when browser storage is blocked or full.
    }
  }, [key, state])

  return [state, setState] as const
}

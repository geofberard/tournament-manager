import { useEffect, useState } from 'react'
import { readBrowserStorage, writeBrowserStorage } from '../services/browserStorage'

export function usePersistedState<T>(key: string, initialValue: T, decode?: (value: unknown) => T) {
  const [state, setState] = useState<T>(() => readBrowserStorage(key, initialValue, decode))

  useEffect(() => {
    writeBrowserStorage(key, state)
  }, [key, state])

  return [state, setState] as const
}

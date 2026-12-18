import { describe, expect, it } from 'vitest'
import { normalizeSearchValue } from './normalizeSearchValue'

describe('normalizeSearchValue', () => {
  it('ignores case and accents while preserving team numbers and punctuation', () => {
    expect(normalizeSearchValue('Équipe Île-de-France 2')).toBe('equipe ile-de-france 2')
  })

  it('handles combining accents like precomposed characters', () => {
    expect(normalizeSearchValue('E\u0301quipe')).toBe(normalizeSearchValue('Équipe'))
  })
})

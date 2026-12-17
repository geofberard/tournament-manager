import { describe, expect, it } from 'vitest'
import { adminCourtLayout } from './adminCourtLayout'

describe('adminCourtLayout', () => {
  it('reserves four mobile columns for the court, status, progress and chevron', () => {
    expect(adminCourtLayout.gridTemplateColumns.xs).toMatch(/^minmax\(.+?\) auto \d+px \d+px$/)
  })

  it.each(['md', 'lg'] as const)('gives both matches equal flexible columns at %s', breakpoint => {
    expect(adminCourtLayout.gridTemplateColumns[breakpoint]).toMatch(/repeat\(2, minmax\(0, \d+fr\)\)/)
  })
})

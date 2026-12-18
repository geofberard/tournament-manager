import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { TeamTerrainView } from './TeamTerrainView'

describe('TeamTerrainView', () => {
  afterEach(cleanup)

  it('should display the venue and map without a fullscreen control', () => {
    render(<TeamTerrainView />)
    expect(screen.getByRole('heading', { level: 1, name: 'Plan des terrains' })).toBeVisible()
    expect(screen.getByText('Gymnase Charles Mildé')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Plan des terrains' })).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Agrandir le plan' })).not.toBeInTheDocument()
  })
})

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AdminSearchField } from './AdminSearchField'

describe('AdminSearchField', () => {
  afterEach(cleanup)

  it('forwards the query and hides the count while the field is empty', () => {
    const onChange = vi.fn()
    render(<AdminSearchField label="Équipe" value="" onChange={onChange} count={5} total={5} />)

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Effacer la recherche' })).not.toBeInTheDocument()
    fireEvent.change(screen.getByRole('textbox', { name: 'Équipe' }), { target: { value: 'Tigres' } })
    expect(onChange).toHaveBeenCalledWith('Tigres')
  })

  it('shows zero matches and lets the user clear the query', () => {
    const onChange = vi.fn()
    render(<AdminSearchField label="Équipe" value="Tigres" onChange={onChange} count={0} total={5} />)

    expect(screen.getByRole('status')).toHaveTextContent('0 / 5')
    fireEvent.click(screen.getByRole('button', { name: 'Effacer la recherche' }))
    expect(onChange).toHaveBeenCalledWith('')
  })
})

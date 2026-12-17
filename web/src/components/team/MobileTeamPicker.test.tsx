import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { MobileTeamPicker } from './MobileTeamPicker'

it('filters teams without accents and returns the selected id', () => {
  const onSelect = vi.fn()
  const teams = [
    { id: '1', name: 'Éclairs', checkedIn: true },
    { id: '2', name: 'Tigres', checkedIn: false },
  ]
  render(<MobileTeamPicker teams={teams} onSelect={onSelect} />)
  fireEvent.click(screen.getByRole('button', { name: 'Choisir une équipe' }))
  expect(screen.getByRole('button', { name: 'Tigres, enregistrement requis' })).toBeVisible()
  const input = screen.getByRole('searchbox')
  fireEvent.change(input, { target: { value: 'absent' } })
  expect(screen.getByRole('status')).toHaveTextContent('Aucune équipe trouvée.')
  fireEvent.change(input, { target: { value: 'ecl' } })
  expect(screen.queryByText('Tigres')).toBeNull()
  fireEvent.click(screen.getByText('Éclairs'))
  expect(onSelect).toHaveBeenCalledWith('1')
})

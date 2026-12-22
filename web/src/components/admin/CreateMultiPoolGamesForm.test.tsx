import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildPhaseTree, usePhaseTree } from '../../hooks/usePhaseTree'
import type { MultiPoolGamesPayload } from '../../services/gamesService'
import { CreateMultiPoolGamesForm } from './CreateMultiPoolGamesForm'

vi.mock('../../hooks/usePhaseTree', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../hooks/usePhaseTree')>()),
  usePhaseTree: vi.fn(),
}))

const phases = [{ id: 'parent', name: 'Brassage', order: 1 }]
const teams = [
  { id: 'tigres', name: 'Tigres' },
  { id: 'lynx', name: 'Lynx' },
  { id: 'aigles', name: 'Aigles' },
  { id: 'renards', name: 'Renards' },
  { id: 'ours', name: 'Ours' },
  { id: 'loups', name: 'Loups' },
]

const renderForm = (onSubmit = vi.fn<(payload: MultiPoolGamesPayload) => Promise<void>>().mockResolvedValue(undefined)) => {
  vi.mocked(usePhaseTree).mockReturnValue({
    phases,
    phaseTree: buildPhaseTree(phases),
    errorMessage: null,
    isLoading: false,
  })
  render(<CreateMultiPoolGamesForm onClose={vi.fn()} onSubmit={onSubmit} phases={phases} teams={teams} />)
  fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Phase parente' }))
  fireEvent.click(screen.getByRole('option', { name: 'Brassage' }))
  return onSubmit
}

const setPoolSize = (value: string) =>
  fireEvent.change(screen.getByRole('spinbutton', { name: 'Équipes par poule' }), { target: { value } })

const selectTeams = (names: string[]) => {
  for (const name of names) fireEvent.click(screen.getByRole('checkbox', { name }))
}

const fillCourts = () => {
  fireEvent.change(screen.getByRole('textbox', { name: 'Terrain de la poule 1' }), { target: { value: ' Central ' } })
  fireEvent.change(screen.getByRole('textbox', { name: 'Terrain de la poule 2' }), { target: { value: 'Annexe' } })
}

describe('CreateMultiPoolGamesForm', () => {
  afterEach(cleanup)
  it('should require a whole number of pools', () => {
    // GIVEN
    renderForm()
    setPoolSize('2')

    // WHEN
    selectTeams(['Tigres', 'Lynx', 'Aigles'])

    // THEN
    expect(screen.getByRole('status')).toHaveTextContent('multiple de 2')
    expect(screen.getByRole('button', { name: 'Créer les poules' })).toBeDisabled()
    expect(screen.queryByRole('textbox', { name: 'Nom de la poule 1' })).not.toBeInTheDocument()
  })

  it('should submit one name and court per pool in selection order without optional times', async () => {
    // GIVEN
    const onSubmit = renderForm()
    setPoolSize('2')
    selectTeams(['Aigles', 'Tigres', 'Renards', 'Lynx'])
    fillCourts()
    fireEvent.change(screen.getByRole('textbox', { name: 'Nom de la poule 2' }), { target: { value: ' Poule B ' } })

    // WHEN
    fireEvent.click(screen.getByRole('button', { name: 'Créer les poules' }))

    // THEN
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({
      parentPhaseId: 'parent',
      teamIds: ['aigles', 'tigres', 'renards', 'lynx'],
      teamsPerPool: 2,
      randomizeTeams: false,
      assignReferees: false,
      pools: [{ name: 'Poule 1', court: 'Central' }, { name: 'Poule B', court: 'Annexe' }],
      startTime: undefined,
      gameDurationMinutes: undefined,
      breakDurationMinutes: undefined,
    }))
  })

  it('should send the requested randomization, schedule and referee settings', async () => {
    // GIVEN
    const onSubmit = renderForm()
    setPoolSize('3')
    selectTeams(teams.map(({ name }) => name))
    fillCourts()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Répartir les équipes aléatoirement' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Attribuer automatiquement un arbitre par match' }))
    fireEvent.change(screen.getByLabelText('Heure de début'), { target: { value: '2026-06-20T09:00' } })
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Temps entre les matchs (min)' }), { target: { value: '0' } })

    // WHEN
    fireEvent.click(screen.getByRole('button', { name: 'Créer les poules' }))

    // THEN
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      randomizeTeams: true,
      assignReferees: true,
      teamsPerPool: 3,
      startTime: new Date(2026, 5, 20, 9),
      gameDurationMinutes: 15,
      breakDurationMinutes: 0,
    })))
  })

  it('should prevent two pools from having the same name', () => {
    // GIVEN
    const onSubmit = renderForm()
    setPoolSize('2')
    selectTeams(['Tigres', 'Lynx', 'Aigles', 'Renards'])
    fillCourts()
    fireEvent.change(screen.getByRole('textbox', { name: 'Nom de la poule 2' }), { target: { value: ' Poule 1 ' } })

    // WHEN
    fireEvent.click(screen.getByRole('button', { name: 'Créer les poules' }))

    // THEN
    expect(screen.getByRole('alert')).toHaveTextContent('Le nom « Poule 1 » est déjà utilisé')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('should let the user retry a failed submission with the same values', async () => {
    // GIVEN
    const onSubmit = renderForm(vi.fn().mockRejectedValueOnce(new Error('API error')))
    setPoolSize('2')
    selectTeams(['Tigres', 'Lynx', 'Aigles', 'Renards'])
    fillCourts()

    // WHEN
    fireEvent.click(screen.getByRole('button', { name: 'Créer les poules' }))

    // THEN
    expect(await screen.findByRole('alert')).toHaveTextContent('La création des poules a échoué')
    expect(screen.getByRole('textbox', { name: 'Terrain de la poule 2' })).toHaveValue('Annexe')
    expect(screen.getByRole('button', { name: 'Créer les poules' })).toBeEnabled()
    expect(onSubmit).toHaveBeenCalledOnce()
  })
})

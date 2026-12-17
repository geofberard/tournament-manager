import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ThemeProvider, createTheme } from '@mui/material'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SWRConfig } from 'swr'
import { AdminPhasesView } from './AdminPhasesView'
import * as phasesService from '../../services/phasesService'
import * as usePhasesModule from '../../hooks/usePhases'

vi.mock('../../hooks/usePhases', () => ({
  usePhases: vi.fn(),
}))

const usePhasesMock = vi.mocked(usePhasesModule.usePhases)

const renderView = () =>
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <ThemeProvider theme={createTheme()}>
        <AdminPhasesView />
      </ThemeProvider>
    </SWRConfig>,
  )

describe('AdminPhasesView', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    vi.clearAllMocks()
  })

  it('should transform phases into a recursively rendered tree', () => {
    // GIVEN
    usePhasesMock.mockReturnValue({
      errorMessage: null,
      isLoading: false,
      phases: [
        {
          id: 'phase-root',
          name: 'Phase de poules',
          order: 1,
        },
        {
          id: 'phase-1',
          name: 'Brassage',
          order: 1,
          parentId: 'phase-root',
          type: 'POOL',
        },
      ],
    })

    // WHEN
    renderView()

    // THEN
    expect(screen.getByRole('heading', { name: 'Phases' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Phase de poules Organisation' })).toBeInTheDocument()
    expect(screen.getByText('Phase de poules')).toBeInTheDocument()
    expect(screen.getByText('Brassage')).toBeInTheDocument()
    expect(screen.queryByText('phase-1')).not.toBeInTheDocument()
  })

  it('should render an empty state when there are no phases', () => {
    // GIVEN
    usePhasesMock.mockReturnValue({
      errorMessage: null,
      isLoading: false,
      phases: [],
    })

    // WHEN
    renderView()

    // THEN
    expect(screen.getByText('Aucune phase disponible.')).toBeInTheDocument()
  })

  it('should render the loading state', () => {
    // GIVEN
    usePhasesMock.mockReturnValue({
      errorMessage: null,
      isLoading: true,
      phases: [],
    })

    // WHEN
    renderView()

    // THEN
    expect(screen.getByRole('progressbar')).toBeInTheDocument()
  })

  it('should render the error message', () => {
    // GIVEN
    usePhasesMock.mockReturnValue({
      errorMessage: 'Phases indisponibles',
      isLoading: false,
      phases: [],
    })

    // WHEN
    renderView()

    // THEN
    expect(screen.getByText('Phases indisponibles')).toBeInTheDocument()
  })

  it('should focus the name field without autocomplete on creation', async () => {
    // GIVEN
    usePhasesMock.mockReturnValue({
      errorMessage: null,
      isLoading: false,
      phases: [],
    })

    renderView()

    // WHEN
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter une phase' }))

    // THEN
    expect(screen.getByRole('heading', { name: 'Nouvelle phase' })).toBeInTheDocument()
    const name = screen.getByRole('textbox', { name: 'Nom' })
    expect(name).toHaveAttribute('autocomplete', 'off')
    await waitFor(() => expect(name).toHaveFocus())
  })

  it('should prefill the parent from a root and reset it for a new top-level phase', async () => {
    usePhasesMock.mockReturnValue({
      errorMessage: null,
      isLoading: false,
      phases: [{ id: 'root', name: 'Finales', order: 2 }],
    })
    renderView()

    fireEvent.click(screen.getByRole('button', { name: 'Ajouter une sous-phase à Finales' }))
    expect(screen.getByRole('combobox', { name: 'Phase parente' })).toHaveTextContent('Finales')
    expect(screen.getByRole('textbox', { name: 'Nom' })).toHaveValue('')

    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Ajouter une phase' }))
    expect(screen.getByRole('combobox', { name: 'Phase parente' })).not.toHaveTextContent('Finales')
  })

  it('should find a nested phase and submit its id as the parent', async () => {
    usePhasesMock.mockReturnValue({
      errorMessage: null,
      isLoading: false,
      phases: [
        { id: 'root', name: 'Finales', order: 1 },
        { id: 'branch', name: 'Consolante', order: 1, parentId: 'root' },
        { id: 'child', name: 'Série A', order: 1, parentId: 'branch' },
        { id: 'other', name: 'Brassage', order: 2 },
      ],
    })
    const create = vi.spyOn(phasesService, 'createPhase').mockResolvedValue({
      id: 'new', name: 'Quart', order: 1, parentId: 'child',
    })
    renderView()

    fireEvent.change(screen.getByRole('textbox', { name: 'Rechercher une phase' }), {
      target: { value: 'serie' },
    })
    expect(screen.getByRole('status')).toHaveTextContent('1 / 4')
    expect(screen.queryByText('Brassage')).not.toBeInTheDocument()
    expect(screen.getByText('Finales')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter une sous-phase à Série A' }))
    expect(screen.getByRole('combobox', { name: 'Phase parente' })).toHaveTextContent('Finales › Consolante › Série A')
    fireEvent.change(screen.getByRole('textbox', { name: 'Nom' }), { target: { value: 'Quart' } })
    fireEvent.click(screen.getByRole('button', { name: 'Sauvegarder' }))
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ name: 'Quart', parentId: 'child' }))
    expect(await screen.findByRole('button', { name: 'Ajouter une phase' })).toBeVisible()
  })

  it('should open the update drawer for the selected phase', async () => {
    usePhasesMock.mockReturnValue({
      errorMessage: null,
      isLoading: false,
      phases: [
        {
          details: 'Tableau principal',
          id: 'phase-main',
          name: 'Principale',
          order: 1,
          type: 'BRACKET',
        },
      ],
    })
    renderView()

    fireEvent.click(screen.getByRole('button', { name: 'Editer Principale' }))

    expect(screen.getByRole('heading', { name: 'Modifier la phase' })).toBeInTheDocument()
    const name = screen.getByDisplayValue('Principale')
    expect(name).toHaveAttribute('autocomplete', 'off')
    await waitFor(() => expect(name).toHaveFocus())
    expect(screen.getByDisplayValue('Tableau principal')).toBeInTheDocument()
  })

})

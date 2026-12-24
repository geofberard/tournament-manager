import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { ThemeProvider, createTheme } from '@mui/material'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Game, GamePayload } from '../../services/gamesService'
import { ManageGameForm } from './ManageGameForm'
import { buildPhaseTree, usePhaseTree } from '../../hooks/usePhaseTree'

vi.mock('../../hooks/usePhaseTree', async () => {
  const actual = await vi.importActual<typeof import('../../hooks/usePhaseTree')>('../../hooks/usePhaseTree')
  return { ...actual, usePhaseTree: vi.fn() }
})

const phases = [
  { id: 'phase-root', name: 'Poules', order: 1 },
  { id: 'phase-1', parentId: 'phase-root', name: 'Brassage', order: 1, type: 'POOL' as const },
]
const teams = [
  { id: 'team-1', name: 'Tigres' },
  { id: 'team-2', name: 'Lynx' },
  { id: 'team-3', name: 'Aigles' },
]
const initialValue: GamePayload = {
  contestants: [{ teamId: 'team-1' }, { teamId: 'team-2' }],
  court: 'Terrain 1',
  phaseId: 'phase-1',
  pointsByTeam: {
    'team-1': 21,
    'team-2': 18,
  },
  refereeId: 'team-1',
  time: new Date(2026, 4, 3, 10, 30),
}

const sourceGames: Game[] = [{
  id: 'semifinal',
  phase: phases[1],
  court: 'Terrain 2',
  status: 'scheduled',
  score: { pointsByTeam: {} },
  contestants: teams.slice(0, 2).map((team) => ({ team })),
}]

const renderForm = (overrides: Partial<GamePayload> = {}, onSubmit = vi.fn().mockResolvedValue(undefined), isUpdate = true) => {
  const onClose = vi.fn()
  vi.mocked(usePhaseTree).mockReturnValue({
    errorMessage: null,
    isLoading: false,
    phases,
    phaseTree: buildPhaseTree(phases),
  })

  render(
    <ThemeProvider theme={createTheme()}>
      <ManageGameForm
        initialValue={{ ...initialValue, ...overrides }}
        onClose={onClose}
        onSubmit={onSubmit}
        teams={teams}
        sourceGames={sourceGames}
        titleLabel={isUpdate ? 'Modifier le match' : 'Créer un match'}
      />
    </ThemeProvider>,
  )

  return { onClose, onSubmit }
}

describe('ManageGameForm', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('should render the provided title and initial values', () => {
    // WHEN
    renderForm()

    // THEN
    expect(screen.getByRole('heading', { name: 'Modifier le match' })).toBeInTheDocument()
    expect(screen.getByDisplayValue('Terrain 1')).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Participant 1' })).toHaveTextContent('Tigres')
    expect(screen.getByRole('combobox', { name: 'Participant 2' })).toHaveTextContent('Lynx')
    expect(screen.getByRole('spinbutton', { name: 'Score Equipe 1' })).toHaveValue(21)
    expect(screen.getByRole('spinbutton', { name: 'Score Equipe 2' })).toHaveValue(18)
  })

  it('should display phase choices in hierarchy order', () => {
    renderForm()

    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Phase' }))

    const options = screen.getAllByRole('option')
    expect(options.map((option) => option.textContent)).toEqual(['Poules', '└Brassage'])
    expect(screen.getByRole('option', { name: 'Brassage' })).toBeInTheDocument()
  })

  it('should submit a trimmed game payload', async () => {
    // GIVEN
    const { onSubmit } = renderForm({
      court: '  Terrain 1  ',
    })

    // WHEN
    fireEvent.click(screen.getByRole('button', { name: 'Sauvegarder' }))

    // THEN
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        ...initialValue,
        court: 'Terrain 1',
      }),
    )
  })

  it('should require exactly two contestants', async () => {
    // GIVEN
    const { onSubmit } = renderForm({ contestants: [{ teamId: 'team-1' }] })

    // WHEN
    fireEvent.submit(screen.getByRole('button', { name: 'Sauvegarder' }).closest('form')!)

    // THEN
    expect(await screen.findByText('Sélectionnez deux participants.')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('should allow the same team in both selectors', () => {
    // GIVEN
    renderForm()

    // WHEN
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Participant 1' }))

    // THEN
    expect(screen.getByRole('option', { name: 'Tigres' })).toBeEnabled()
    expect(screen.getByRole('option', { name: 'Lynx' })).toBeEnabled()
    expect(screen.getByRole('option', { name: 'Aigles' })).toBeEnabled()
  })

  it('should clear the previous team score when changing a contestant', () => {
    // GIVEN
    renderForm()
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Participant 1' }))

    // WHEN
    fireEvent.click(screen.getByRole('option', { name: 'Aigles' }))

    // THEN
    expect(screen.getByRole('spinbutton', { name: 'Score Equipe 1' })).toHaveValue(null)
    expect(screen.getByRole('spinbutton', { name: 'Score Equipe 2' })).toHaveValue(18)
  })

  it('should require both scores when one score is provided', async () => {
    // GIVEN
    const { onSubmit } = renderForm({ pointsByTeam: null })
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Score Equipe 1' }), {
      target: { value: '12' },
    })

    // WHEN
    fireEvent.click(screen.getByRole('button', { name: 'Sauvegarder' }))

    // THEN
    expect(
      await screen.findByText('Renseignez le score des deux equipes ou laissez les deux scores vides.'),
    ).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('should submit scores linked to selected teams', async () => {
    // GIVEN
    const { onSubmit } = renderForm({ pointsByTeam: null })
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Score Equipe 1' }), {
      target: { value: '12' },
    })
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Score Equipe 2' }), {
      target: { value: '9' },
    })

    // WHEN
    fireEvent.click(screen.getByRole('button', { name: 'Sauvegarder' }))

    // THEN
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        ...initialValue,
        pointsByTeam: {
          'team-1': 12,
          'team-2': 9,
        },
      }),
    )
  })

  it('should submit an empty score when both score fields are cleared', async () => {
    // GIVEN
    const { onSubmit } = renderForm()
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Score Equipe 1' }), {
      target: { value: '' },
    })
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Score Equipe 2' }), {
      target: { value: '' },
    })

    // WHEN
    fireEvent.click(screen.getByRole('button', { name: 'Sauvegarder' }))

    // THEN
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        ...initialValue,
        pointsByTeam: null,
      }),
    )
  })

  it('should display the submission error and enable retry', async () => {
    // GIVEN
    const onSubmit = vi.fn().mockRejectedValueOnce(new Error('API indisponible'))
    renderForm({}, onSubmit)

    // WHEN
    fireEvent.click(screen.getByRole('button', { name: 'Sauvegarder' }))

    // THEN
    expect(await screen.findByText('API indisponible')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sauvegarder' })).toBeEnabled()
  })

  it('should close when clicking cancel', () => {
    // GIVEN
    const { onClose } = renderForm()

    // WHEN
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }))

    // THEN
    expect(onClose).toHaveBeenCalled()
  })

  it('should submit two outcome rules without keeping previous teams or scores', async () => {
    // GIVEN
    const { onSubmit } = renderForm()

    // WHEN
    for (const outcome of ['Vainqueur', 'Perdant']) {
      fireEvent.click(screen.getAllByRole('button', { name: 'Lier à un match' })[0])
      fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Match source' }))
      fireEvent.click(screen.getByRole('option', { name: /Tigres – Lynx/ }))
      fireEvent.click(screen.getByRole('radio', { name: outcome }))
      fireEvent.click(screen.getByRole('button', { name: 'Valider' }))
      expect(screen.queryByRole('spinbutton', { name: 'Score Equipe 1' })).not.toBeInTheDocument()
    }
    fireEvent.click(screen.getByRole('button', { name: 'Sauvegarder' }))

    // THEN
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      contestants: [
        { rule: { sourceGameId: 'semifinal', outcome: 'WINNER' } },
        { rule: { sourceGameId: 'semifinal', outcome: 'LOSER' } },
      ],
      pointsByTeam: null,
    })))
  })

  it('should link a participant during creation and clear both scores only on confirmation', async () => {
    // GIVEN
    const { onSubmit } = renderForm({}, undefined, false)
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Participant 2' }))
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(teams.map((team) => team.name))
    fireEvent.click(screen.getByRole('option', { name: 'Lynx' }))
    const link = screen.getAllByRole('button', { name: 'Lier à un match' })[1]
    fireEvent.click(link)
    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.getByRole('button', { name: 'Valider' })).toBeDisabled()
    fireEvent.click(dialog.getByRole('button', { name: 'Annuler' }))
    expect(screen.getByRole('spinbutton', { name: 'Score Equipe 2' })).toHaveValue(18)

    // WHEN
    fireEvent.click(link)
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Match source' }))
    fireEvent.click(screen.getByRole('option', { name: /Tigres – Lynx/ }))
    fireEvent.click(screen.getByRole('radio', { name: 'Perdant' }))
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }))

    // THEN
    expect(screen.getByRole('group', { name: 'Participant 2' })).toHaveTextContent('Perdant attendu')
    expect(screen.queryByRole('button', { name: 'Afficher la règle du participant 2' })).not.toBeInTheDocument()
    expect(screen.queryByText('En attente')).not.toBeInTheDocument()
    expect(screen.queryByRole('spinbutton', { name: 'Score Equipe 2' })).not.toBeInTheDocument()
    expect(screen.getByRole('spinbutton', { name: 'Score Equipe 1' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Sauvegarder' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      contestants: [{ teamId: 'team-1' }, { rule: { sourceGameId: 'semifinal', outcome: 'LOSER' } }],
      pointsByTeam: null,
    })))
  })

  it('should allow a linked participant to be replaced with a team during creation', () => {
    // GIVEN
    renderForm({
      contestants: [{ rule: { sourceGameId: 'semifinal', outcome: 'WINNER' } }, { teamId: 'team-2' }],
      pointsByTeam: null,
    }, undefined, false)

    // WHEN
    fireEvent.click(screen.getByRole('button', { name: 'Choisir une équipe' }))
    fireEvent.click(screen.getByRole('option', { name: 'Aigles' }))

    // THEN
    expect(screen.getByRole('combobox', { name: 'Participant 1' })).toHaveTextContent('Aigles')
    expect(screen.getByRole('spinbutton', { name: 'Score Equipe 1' })).toBeEnabled()
    expect(screen.getByRole('spinbutton', { name: 'Score Equipe 2' })).toBeEnabled()
  })

  it('should offer the team select and match link side by side for an empty participant', () => {
    renderForm({ contestants: [{}, { teamId: 'team-2' }], pointsByTeam: null }, undefined, false)

    expect(screen.getByRole('combobox', { name: 'Participant 1' })).toHaveTextContent('Choisir une équipe')
    expect(screen.queryByRole('spinbutton', { name: 'Score Equipe 1' })).not.toBeInTheDocument()
    expect(screen.getByText('OU')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Lier à un autre match' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Lier à un match' })).toBeInTheDocument()
  })

  it('should retain the team and its rule when editing the court', async () => {
    // GIVEN
    const contestants = [
      { teamId: 'team-1', rule: { sourceGameId: 'semifinal', outcome: 'WINNER' as const } },
      { teamId: 'team-2' },
    ]
    const { onSubmit } = renderForm({ contestants })
    expect(screen.getAllByText('Tigres').length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Afficher la règle du participant 1' })).toHaveTextContent('Tigres')
    expect(screen.queryByRole('textbox', { name: 'Participant 1' })).not.toBeInTheDocument()
    expect(screen.getByText('Issu d’une règle')).toBeInTheDocument()
    expect(screen.queryByText(/Brassage · Terrain 2/)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Afficher la règle du participant 1' }))
    expect(screen.getByText(/Brassage · Terrain 2/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Afficher la règle du participant 1' }))
    expect(screen.queryByText(/Brassage · Terrain 2/)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Afficher la règle du participant 1' }))
    expect(screen.getByRole('spinbutton', { name: 'Score Equipe 1' })).toHaveValue(21)

    // WHEN
    fireEvent.click(screen.getByRole('button', { name: 'Modifier le lien' }))
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }))
    fireEvent.change(screen.getByDisplayValue('Terrain 1'), { target: { value: 'Central' } })
    fireEvent.click(screen.getByRole('button', { name: 'Sauvegarder' }))

    // THEN
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({
      ...initialValue, contestants: [{ rule: contestants[0].rule }, contestants[1]], court: 'Central',
    }))
  })

  it('should allow scores and independent details for two resolved match links', async () => {
    const { onSubmit } = renderForm({
      contestants: [
        { teamId: 'team-1', rule: { sourceGameId: 'semifinal', outcome: 'WINNER' } },
        { teamId: 'team-2', rule: { sourceGameId: 'semifinal', outcome: 'LOSER' } },
      ],
      pointsByTeam: null,
    })

    expect(screen.getByRole('spinbutton', { name: 'Score Equipe 1' })).toBeEnabled()
    expect(screen.getByRole('spinbutton', { name: 'Score Equipe 2' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: 'Afficher la règle du participant 1' }))
    fireEvent.click(screen.getByRole('button', { name: 'Afficher la règle du participant 2' }))
    expect(screen.getByRole('button', { name: 'Afficher la règle du participant 1' })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: 'Afficher la règle du participant 2' })).toHaveAttribute('aria-expanded', 'true')
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Score Equipe 1' }), { target: { value: '21' } })
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Score Equipe 2' }), { target: { value: '18' } })
    fireEvent.click(screen.getByRole('button', { name: 'Sauvegarder' }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      contestants: [
        { rule: { sourceGameId: 'semifinal', outcome: 'WINNER' } },
        { rule: { sourceGameId: 'semifinal', outcome: 'LOSER' } },
      ],
      pointsByTeam: { 'team-1': 21, 'team-2': 18 },
    })))
  })

  it('should remove the rule when choosing a team directly', async () => {
    // GIVEN
    const { onSubmit } = renderForm({
      contestants: [
        { teamId: 'team-1', rule: { sourceGameId: 'semifinal', outcome: 'WINNER' } },
        { teamId: 'team-2' },
      ],
      pointsByTeam: null,
    })

    // WHEN
    fireEvent.click(screen.getByRole('button', { name: 'Afficher la règle du participant 1' }))
    fireEvent.click(screen.getByRole('button', { name: 'Choisir une équipe' }))
    fireEvent.click(screen.getByRole('option', { name: 'Aigles' }))
    fireEvent.click(screen.getByRole('button', { name: 'Sauvegarder' }))

    // THEN
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      contestants: [{ teamId: 'team-3' }, { teamId: 'team-2' }],
    })))
  })

  it('should keep the score when removing only the rule', async () => {
    // GIVEN
    const { onSubmit } = renderForm({
      contestants: [
        { teamId: 'team-1', rule: { sourceGameId: 'semifinal', outcome: 'WINNER' } },
        { teamId: 'team-2' },
      ],
    })

    // WHEN
    fireEvent.click(screen.getByRole('button', { name: 'Afficher la règle du participant 1' }))
    fireEvent.click(screen.getByRole('button', { name: 'Choisir une équipe' }))
    fireEvent.click(screen.getByRole('option', { name: 'Tigres' }))
    fireEvent.click(screen.getByRole('button', { name: 'Sauvegarder' }))

    // THEN
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(initialValue))
  })
})

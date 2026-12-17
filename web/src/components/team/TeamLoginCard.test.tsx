import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ThemeProvider, createTheme } from '@mui/material'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TeamLoginCard } from './TeamLoginCard'
import type { Team } from '../../services/teamsService'

const teams: Team[] = [
  { id: 'team-1', name: 'Aigles' },
  { id: 'team-2', name: 'Tigres', checkedIn: true },
]

const renderCard = (props?: Partial<React.ComponentProps<typeof TeamLoginCard>>) =>
  render(
    <ThemeProvider theme={createTheme()}>
      <TeamLoginCard
        currentTeam={null}
        errorMessage={null}
        isLoading={false}
        onTeamChange={vi.fn()}
        teams={teams}
        {...props}
      />
    </ThemeProvider>,
  )

describe('TeamLoginCard', () => {
  afterEach(cleanup)

  it('opens and closes help without selecting a team or linking to the public site', async () => {
    const onTeamChange = vi.fn()
    renderCard({ onTeamChange, teams: [] })
    expect(screen.queryByRole('link', { name: /espace public/ })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Mon équipe n’apparaît pas ?' }))
    const help = screen.getByRole('dialog', { name: 'Besoin d’aide ?' })
    expect(help).toHaveTextContent('table de marque')
    fireEvent.click(screen.getByRole('button', { name: 'Fermer' }))
    await waitFor(() => expect(help).not.toBeInTheDocument())
    expect(onTeamChange).not.toHaveBeenCalled()
  })

  it('should render the available teams in the select menu', () => {
    // GIVEN
    renderCard()

    // WHEN
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Choisir une équipe' }))

    // THEN
    expect(screen.getByRole('option', { name: 'Aigles, enregistrement requis' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Tigres' })).toBeInTheDocument()
  })

  it('should block a locked team until its presence is confirmed', () => {
    const onTeamChange = vi.fn()
    const card = (list: Team[]) => (
      <TeamLoginCard currentTeam={null} errorMessage={null} isLoading={false} onTeamChange={onTeamChange} teams={list} />
    )
    const { rerender } = render(card(teams))
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Choisir une équipe' }))
    fireEvent.click(screen.getByRole('option', { name: 'Aigles, enregistrement requis' }))

    expect(onTeamChange).not.toHaveBeenCalled()
    expect(screen.getByRole('status')).toHaveTextContent('Merci de vous enregistrer à la table de marque.')

    rerender(card([{ ...teams[0], checkedIn: true }, teams[1]]))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(onTeamChange).not.toHaveBeenCalled()
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Choisir une équipe' }))
    fireEvent.click(screen.getByRole('option', { name: 'Aigles' }))
    expect(onTeamChange).toHaveBeenCalledOnce()
  })

  it('should show the selected team summary', () => {
    // WHEN
    renderCard({ currentTeam: teams[1] })

    // THEN
    expect(screen.getByText('Équipe sélectionnée : Tigres')).toBeInTheDocument()
  })

  it('should forward selection changes', () => {
    // GIVEN
    const onTeamChange = vi.fn()
    const { container } = renderCard({ onTeamChange })
    const selectInput = container.querySelector('input')

    expect(selectInput).not.toBeNull()

    // WHEN
    fireEvent.change(selectInput as HTMLInputElement, { target: { value: 'team-2' } })

    // THEN
    expect(onTeamChange).toHaveBeenCalled()
  })

  it('should show an error message when loading fails', () => {
    // WHEN
    renderCard({ errorMessage: 'API indisponible' })

    // THEN
    expect(screen.getByText('API indisponible')).toBeInTheDocument()
  })

  it('should show a loading indicator while teams are loading', () => {
    // WHEN
    renderCard({ isLoading: true })

    // THEN
    expect(screen.getByRole('progressbar')).toBeInTheDocument()
  })

  it('should show an empty state when no team is available', () => {
    // WHEN
    renderCard({ teams: [] })

    // THEN
    expect(screen.getByText('Aucune équipe disponible.')).toBeInTheDocument()
  })
})

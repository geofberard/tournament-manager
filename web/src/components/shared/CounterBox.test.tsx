import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ThemeProvider, createTheme } from '@mui/material'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CounterBox } from './CounterBox'
import type { Team } from '../../generated/api-client'

const renderBox = (team: Team, score: number, highlight: boolean, onChangeScore: (teamId: string, delta: number) => void, onSetScore = vi.fn()) =>
  render(
    <ThemeProvider theme={createTheme()}>
      <ul>
        <CounterBox team={team} score={score} highlight={highlight} onChangeScore={onChangeScore} onSetScore={onSetScore} />
      </ul>
    </ThemeProvider>,
  )

describe('CounterBox', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  const team: Team = { id: 'team-1', name: 'Aigles' }

  it('should render the team name and score', () => {
    renderBox(team, 5, false, vi.fn())

    expect(screen.getByText('Aigles')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Score de Aigles' })).toHaveValue('5')
  })

  it('should render add and remove buttons', () => {
    renderBox(team, 2, false, vi.fn())

    expect(screen.getByRole('button', { name: 'Ajouter un point à Aigles' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retirer un point à Aigles' })).toBeInTheDocument()
  })

  it('should call onChangeScore when buttons are clicked', () => {
    const onChangeScore = vi.fn()
    renderBox(team, 10, true, onChangeScore)

    fireEvent.click(screen.getByRole('button', { name: 'Ajouter un point à Aigles' }))
    fireEvent.click(screen.getByRole('button', { name: 'Retirer un point à Aigles' }))

    expect(onChangeScore).toHaveBeenCalledWith('team-1', 1)
    expect(onChangeScore).toHaveBeenCalledWith('team-1', -1)
  })

  it('should accept whole numbers and restore the score if the field is left empty', () => {
    const onSetScore = vi.fn()
    renderBox(team, 5, false, vi.fn(), onSetScore)

    const input = screen.getByRole('textbox', { name: 'Score de Aigles' })
    fireEvent.change(input, { target: { value: '-1' } })
    fireEvent.change(input, { target: { value: '1.5' } })
    expect(onSetScore).not.toHaveBeenCalled()

    fireEvent.change(input, { target: { value: '' } })
    expect(input).toHaveValue('')
    fireEvent.blur(input)
    expect(input).toHaveValue('5')

    fireEvent.change(input, { target: { value: '21' } })
    expect(onSetScore).toHaveBeenCalledWith('team-1', 21)
  })
})

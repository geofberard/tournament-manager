import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useTeams } from '../../hooks/useTeams'
import { TeamCheckInBanner } from './TeamCheckInBanner'

vi.mock('../../hooks/useTeams', () => ({ useTeams: vi.fn() }))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('TeamCheckInBanner', () => {
  it('does not show an empty attendance list', () => {
    vi.mocked(useTeams).mockReturnValue({ teams: [], isLoading: false, errorMessage: null })
    const { container } = render(<TeamCheckInBanner />)
    expect(container).toBeEmptyDOMElement()
  })

  it('hides after the last check-in and reappears if it is undone', () => {
    const setAttendance = (checkedIn: boolean) => vi.mocked(useTeams).mockReturnValue({
      teams: [{ id: '1', name: 'Aigles', checkedIn }], isLoading: false, errorMessage: null,
    })

    setAttendance(false)
    const { rerender, container } = render(<TeamCheckInBanner />)
    expect(screen.getByText('0 %')).toBeInTheDocument()

    setAttendance(true)
    rerender(<TeamCheckInBanner />)
    expect(container).toBeEmptyDOMElement()

    setAttendance(false)
    rerender(<TeamCheckInBanner />)
    expect(screen.getByText('Aigles')).toBeInTheDocument()
  })
})

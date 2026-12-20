import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PublicView } from './PublicView'
import tournamentQrCode from '../../assets/qrcode.png?inline'
import { useTeams } from '../../hooks/useTeams'
import { mockScreenWidth } from '../../test/publicFixtures'
import * as usePhasesHook from '../../hooks/usePhases'
import { KIOSK_MODE_STORAGE_KEY } from '../../hooks/usePublicLayout'

vi.mock('../../hooks/useTeams', () => ({ useTeams: vi.fn() }))
vi.mock('../../hooks/usePhases', () => ({
  usePhases: vi.fn(),
}))

const usePhasesMock = vi.mocked(usePhasesHook.usePhases)

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/public" element={<PublicView />}>
          <Route index element={<div>Contenu terrains</div>} />
          <Route path="terrains/:court" element={<div>Contenu terrain</div>} />
          <Route path="infos" element={<div>Contenu infos</div>} />
          <Route path="matchs" element={<div>Contenu matchs</div>} />
          <Route path="classements" element={<div>Contenu classements</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  localStorage.clear()
  mockScreenWidth(false)
})

describe('PublicView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    usePhasesMock.mockReturnValue({
      phases: [{ id: 'phase-1', type: 'POOL', name: 'Phase 1', order: 1 }],
      isLoading: false,
      errorMessage: null,
    })
  })

  it('should display an info message if no tournament is configured', () => {
    usePhasesMock.mockReturnValue({ phases: [], isLoading: false, errorMessage: null })

    renderAt('/public')

    expect(screen.getByText("Aucun tournoi n'est configuré pour le moment.")).toBeInTheDocument()
    expect(screen.queryByText('Contenu terrains')).not.toBeInTheDocument()
  })

  it('should display the header and the current section content', () => {
    renderAt('/public')

    expect(screen.getByText('Suivi du tournoi')).toBeInTheDocument()
    expect(screen.getByText('Contenu terrains')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Terrains' })).toHaveClass('Mui-selected')
  })

  it('opens the supplied tournament QR code from the header', () => {
    renderAt('/public')

    expect(screen.queryByRole('img', { name: 'QR Code du tournoi' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Suivez le tournoi sur votre téléphone' }))

    expect(screen.getByRole('dialog', { name: 'Partager le tournoi' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'QR Code du tournoi' })).toHaveAttribute('src', tournamentQrCode)
  })

  it('should keep the courts section selected on a court detail page', () => {
    renderAt('/public/terrains/Terrain%201')

    expect(screen.getByText('Contenu terrain')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Terrains' })).toHaveClass('Mui-selected')
  })

  it('should navigate between sections', () => {
    renderAt('/public')

    fireEvent.click(screen.getByRole('button', { name: 'Classements' }))

    expect(screen.getByText('Contenu classements')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Classements' })).toHaveClass('Mui-selected')
    expect(screen.getByTestId('active-tab-indicator')).toHaveStyle({ transform: 'translateX(200%)' })

    fireEvent.click(screen.getByRole('button', { name: 'Matchs' }))

    expect(screen.getByText('Contenu matchs')).toBeInTheDocument()
  })

  describe('team check-in', () => {
    beforeEach(() => {
      mockScreenWidth(true)
      vi.mocked(useTeams).mockReturnValue({
        teams: [
          { id: '1', name: 'Aigles', checkedIn: true },
          { id: '2', name: 'Lions', checkedIn: false },
        ],
        isLoading: false,
        errorMessage: null,
      })
    })

    it.each(['/public', '/public?borne'])('keeps the attendance list across tabs on large screens at %s', (path) => {
      renderAt(path)
      expect(useTeams).toHaveBeenCalledWith({ refreshInterval: 30_000 })
      expect(screen.getByText('50 %')).toBeInTheDocument()
      expect(screen.getByText('1 sur 2 confirmées')).toBeInTheDocument()
      expect(screen.getByText('Votre équipe est en rouge ?').parentElement).toHaveTextContent(
        'Passez nous voir à la table de marque.',
      )
      expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
        'Présence confirméeAigles', 'Équipe attendue à la table de marqueLions',
      ])
      for (const name of ['Matchs', 'Classements', 'Infos', 'Terrains']) {
        fireEvent.click(screen.getByRole('button', { name }))
        expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50')
      }
    })

    it('shows pending teams even before phases are configured', () => {
      usePhasesMock.mockReturnValue({ phases: [], isLoading: false, errorMessage: null })
      renderAt('/public?borne')
      expect(screen.getByText('Présence des équipes')).toBeInTheDocument()
    })

    it.each(['/public', '/public?borne'])('does not request teams on small screens at %s', (path) => {
      mockScreenWidth(false)
      renderAt(path)
      expect(useTeams).not.toHaveBeenCalled()
    })
  })

  it.each(['/public', '/public?borne'])('closes the Instagram QR code after 30 seconds at %s', (path) => {
    vi.useFakeTimers()
    renderAt(path)

    fireEvent.click(screen.getByRole('button', { name: 'Afficher le QR code Instagram' }))

    expect(screen.getByRole('img', { name: 'QR code Instagram du SCUF Volley' })).toBeVisible()

    act(() => {
      vi.advanceTimersByTime(30_000)
    })
    act(() => {
      vi.advanceTimersByTime(500)
    })

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByText('Contenu terrains')).toBeInTheDocument()
  })

  describe('kiosk mode', () => {
    it('should come back to the courts after one minute without interaction once enabled', () => {
      vi.useFakeTimers()
      renderAt('/public/matchs?borne')

      act(() => {
        vi.advanceTimersByTime(40_000)
      })
      fireEvent.pointerDown(screen.getByText('Contenu matchs'))
      act(() => {
        vi.advanceTimersByTime(40_000)
      })

      expect(screen.getByText('Contenu matchs')).toBeInTheDocument()

      act(() => {
        vi.advanceTimersByTime(20_000)
      })

      expect(screen.getByText('Contenu terrains')).toBeInTheDocument()
    })

    it('should remember the kiosk mode on the device', () => {
      vi.useFakeTimers()
      localStorage.setItem(KIOSK_MODE_STORAGE_KEY, 'true')
      renderAt('/public/classements')

      act(() => {
        vi.advanceTimersByTime(60_000)
      })

      expect(screen.getByText('Contenu terrains')).toBeInTheDocument()
    })

    it('should not come back automatically on personal devices', () => {
      vi.useFakeTimers()
      renderAt('/public/matchs')

      act(() => {
        vi.advanceTimersByTime(120_000)
      })

      expect(screen.getByText('Contenu matchs')).toBeInTheDocument()
    })
  })
})

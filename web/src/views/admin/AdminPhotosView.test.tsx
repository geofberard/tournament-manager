import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { SWRConfig } from 'swr'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TeamPhoto } from '../../generated/api-client'
import { teamPhotosApi } from '../../services/apiClient'
import { AdminPhotosView } from './AdminPhotosView'

vi.mock('../../services/apiClient', () => ({
  teamPhotosApi: { listTeamPhotos: vi.fn(), deleteTeamPhoto: vi.fn() },
}))

const photo = (id: string, teamName: string): TeamPhoto => ({
  id,
  teamId: teamName,
  teamName,
  url: `/api/team-photos/${id}/file`,
  contentType: 'image/png',
  sizeBytes: 1200,
  createdAt: new Date('2026-12-19T13:30:00Z'),
})

const aigles = photo('aigles-1', 'Les Aigles')
const secondAigles = photo('aigles-2', 'Les Aigles')
const etoiles = photo('etoiles-1', 'Étoiles')

const listPhotos = vi.mocked(teamPhotosApi.listTeamPhotos)
const deletePhoto = vi.mocked(teamPhotosApi.deleteTeamPhoto)

const renderView = () => render(
  <SWRConfig value={{ provider: () => new Map(), shouldRetryOnError: false }}>
    <AdminPhotosView />
  </SWRConfig>,
)

describe('AdminPhotosView', () => {
  beforeEach(() => {
    listPhotos.mockReset()
    deletePhoto.mockReset().mockResolvedValue(undefined)
  })
  afterEach(cleanup)

  it('should show each uploaded photo and open it at full size', async () => {
    listPhotos.mockResolvedValue([aigles, secondAigles, etoiles])
    renderView()

    const photos = await screen.findAllByRole('button', { name: /Les Aigles/ })
    expect(photos).toHaveLength(2)
    expect(screen.getByRole('button', { name: /Étoiles/ })).toBeVisible()
    expect(photos[1].closest('li')?.querySelector('img')).toHaveAttribute('src', secondAigles.url)

    fireEvent.click(photos[1])
    const dialog = screen.getByRole('dialog', { name: 'Les Aigles' })
    expect(within(dialog).getByRole('img', { name: 'Photo de l’équipe Les Aigles' })).toHaveAttribute('src', secondAigles.url)

    fireEvent.click(within(dialog).getByRole('button', { name: 'Fermer la photo' }))
    await waitFor(() => expect(dialog).not.toBeInTheDocument())
  })

  it('should offer the original photo as a download with the team name and format', async () => {
    listPhotos.mockResolvedValue([etoiles])
    renderView()

    const card = await screen.findByRole('listitem')
    const shortcut = within(card).getByRole('link', { name: 'Télécharger la photo' })
    expect(shortcut).toHaveAttribute('href', etoiles.url)
    expect(shortcut).toHaveAttribute('download', 'etoiles-etoiles-1.png')

    fireEvent.click(within(card).getByRole('button', { name: /Étoiles/ }))
    const preview = screen.getByRole('dialog', { name: 'Étoiles' })
    const download = within(preview).getByRole('link', { name: 'Télécharger' })
    expect(download).toHaveAttribute('href', etoiles.url)
    expect(download).toHaveAttribute('download', 'etoiles-etoiles-1.png')
  })

  it('should delete only the open photo after confirmation', async () => {
    listPhotos.mockResolvedValue([aigles, secondAigles, etoiles])
    renderView()

    const cards = await screen.findAllByRole('button', { name: /Les Aigles/ })
    fireEvent.click(cards[1])
    const preview = screen.getByRole('dialog', { name: 'Les Aigles' })
    fireEvent.click(within(preview).getByRole('button', { name: 'Supprimer la photo' }))
    const confirmation = screen.getByRole('dialog', { name: 'Supprimer ?' })
    expect(deletePhoto).not.toHaveBeenCalled()

    fireEvent.click(within(confirmation).getByRole('button', { name: 'Supprimer' }))
    expect(await screen.findByText('Photo supprimée.')).toBeVisible()
    expect(deletePhoto).toHaveBeenCalledExactlyOnceWith({ photoId: secondAigles.id, xTeamId: secondAigles.teamId })
    const remaining = await screen.findByRole('button', { name: /Les Aigles/ })
    expect(remaining.closest('li')?.querySelector('img')).toHaveAttribute('src', aigles.url)
    expect(screen.getByRole('button', { name: /Étoiles/ })).toBeVisible()
  })

  it('should confirm deletion from a card without opening the full-size photo', async () => {
    listPhotos.mockResolvedValue([aigles, etoiles])
    renderView()

    const cards = await screen.findAllByRole('listitem')
    fireEvent.click(within(cards[0]).getByRole('button', { name: 'Supprimer la photo' }))
    const confirmation = screen.getByRole('dialog', { name: 'Supprimer ?' })
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
    expect(deletePhoto).not.toHaveBeenCalled()

    fireEvent.click(within(confirmation).getByRole('button', { name: 'Supprimer' }))
    expect(deletePhoto).toHaveBeenCalledExactlyOnceWith({ photoId: aigles.id, xTeamId: aigles.teamId })
    await waitFor(() => expect(cards[0]).not.toBeInTheDocument())
    expect(await screen.findByRole('button', { name: /Étoiles/ })).toBeVisible()
  })

  it('should keep the photo accessible when deletion fails', async () => {
    listPhotos.mockResolvedValue([aigles])
    deletePhoto.mockRejectedValueOnce(new Error('Service indisponible'))
    renderView()

    fireEvent.click(await screen.findByRole('button', { name: /Les Aigles/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Supprimer la photo' }))
    const confirmation = screen.getByRole('dialog', { name: 'Supprimer ?' })
    fireEvent.click(within(confirmation).getByRole('button', { name: 'Supprimer' }))

    expect(await within(confirmation).findByRole('alert')).toHaveTextContent('Impossible de supprimer')
    fireEvent.click(within(confirmation).getByRole('button', { name: 'Annuler' }))
    const preview = await screen.findByRole('dialog', { name: 'Les Aigles' })
    expect(within(preview).getByRole('link', { name: 'Télécharger' })).toBeVisible()
  })

  it('should filter by team even when accents and casing differ', async () => {
    listPhotos.mockResolvedValue([aigles, etoiles])
    renderView()

    const search = await screen.findByRole('textbox', { name: 'Rechercher une équipe' })
    fireEvent.change(search, { target: { value: 'ETOILES' } })
    expect(screen.getByRole('button', { name: /Étoiles/ })).toBeVisible()
    expect(screen.queryByRole('button', { name: /Les Aigles/ })).not.toBeInTheDocument()

    fireEvent.change(search, { target: { value: 'tigre' } })
    expect(screen.getByText('Aucune photo pour cette recherche.')).toBeVisible()
  })

  it('should show loading, an empty collection, and newly uploaded photos after refresh', async () => {
    listPhotos.mockResolvedValueOnce([]).mockResolvedValueOnce([aigles])
    renderView()

    expect(screen.getByRole('progressbar', { name: 'Chargement des photos' })).toBeVisible()
    expect(await screen.findByText('Aucune photo envoyée pour le moment.')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Actualiser' }))
    expect(await screen.findByRole('button', { name: /Les Aigles/ })).toBeVisible()
    expect(listPhotos).toHaveBeenCalledTimes(2)
  })

  it('should report a failed list request and let the admin retry', async () => {
    listPhotos.mockRejectedValueOnce(new Error('Service indisponible')).mockResolvedValueOnce([aigles])
    renderView()

    expect(await screen.findByRole('alert')).toHaveTextContent('Impossible de charger les photos des équipes.')
    fireEvent.click(screen.getByRole('button', { name: 'Actualiser' }))
    expect(await screen.findByRole('button', { name: /Les Aigles/ })).toBeVisible()
  })

  it('should leave the team information visible when a photo cannot load', async () => {
    listPhotos.mockResolvedValue([aigles])
    renderView()

    const card = await screen.findByRole('listitem')
    fireEvent.error(card.querySelector('img')!)
    expect(within(card).getByText('Photo indisponible')).toBeVisible()
    expect(within(card).getByText('Les Aigles')).toBeVisible()
  })
})

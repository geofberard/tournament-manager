import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { SWRConfig } from 'swr'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ResponseError } from '../../generated/api-client/runtime'
import { teamPhotosApi } from '../../services/apiClient'
import { TeamPhotoDialog } from './TeamPhotoDialog'

vi.mock('../../services/apiClient', () => ({
  teamPhotosApi: {
    uploadTeamPhoto: vi.fn(),
    previewUploadedTeamPhoto: vi.fn(),
    deleteTeamPhoto: vi.fn(),
  },
}))

const teamId = 'aigles'
const storageKey = `team-photo:${teamId}`
const firstFile = new File(['image'], 'groupe.jpg', { type: 'image/jpeg' })
const secondFile = new File(['image'], 'terrain.jpg', { type: 'image/jpeg' })

const renderDialog = (id = teamId) => render(
  <SWRConfig value={{ provider: () => new Map() }}>
    <TeamPhotoDialog teamId={id} onClose={vi.fn()} />
  </SWRConfig>,
)

const gallery = () => document.querySelector<HTMLInputElement>('input[type=file][multiple]')!

describe('TeamPhotoDialog', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:team-photo')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
    vi.mocked(teamPhotosApi.uploadTeamPhoto).mockImplementation(async ({ file }) => ({
      id: file === firstFile ? 'groupe' : 'terrain',
      teamId,
      teamName: 'Aigles',
      url: '/api/team-photos/photo-aigles/file',
      contentType: file.type,
      sizeBytes: file.size,
      createdAt: new Date(),
    }))
    vi.mocked(teamPhotosApi.previewUploadedTeamPhoto).mockResolvedValue(firstFile)
    vi.mocked(teamPhotosApi.deleteTeamPhoto).mockResolvedValue(undefined)
  })

  afterEach(() => {
    cleanup()
    window.localStorage.clear()
    vi.restoreAllMocks()
  })

  it('offers the rear camera and uploads multiple gallery photos after confirmation', async () => {
    renderDialog()
    const camera = document.querySelector<HTMLInputElement>('input[capture=environment]')!
    const cameraClick = vi.spyOn(camera, 'click')

    fireEvent.click(screen.getByRole('button', { name: 'Appareil photo' }))
    expect(cameraClick).toHaveBeenCalledOnce()
    fireEvent.change(gallery(), { target: { files: [firstFile, secondFile] } })
    expect(screen.getByText('groupe.jpg')).toBeVisible()
    expect(screen.getByText('terrain.jpg')).toBeVisible()
    expect(teamPhotosApi.uploadTeamPhoto).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Envoyer 2 photos' }))
    expect(await screen.findByText('2 photos envoyées.')).toBeVisible()
    expect(teamPhotosApi.uploadTeamPhoto).toHaveBeenNthCalledWith(1, { xTeamId: teamId, file: firstFile })
    expect(teamPhotosApi.uploadTeamPhoto).toHaveBeenNthCalledWith(2, { xTeamId: teamId, file: secondFile })
    expect(window.localStorage.getItem(storageKey)).toBe(JSON.stringify(['terrain', 'groupe']))
  })

  it('keeps the existing photo and retries only the file whose upload failed', async () => {
    window.localStorage.setItem(storageKey, JSON.stringify('ancienne'))
    vi.mocked(teamPhotosApi.uploadTeamPhoto)
      .mockRejectedValueOnce(new ResponseError(new Response(null, { status: 415 })))
    renderDialog()

    expect(await screen.findByRole('img', { name: 'Votre photo d’équipe' })).toBeVisible()
    expect(teamPhotosApi.previewUploadedTeamPhoto).toHaveBeenCalledWith({ teamId, xTeamPhotoId: 'ancienne' })
    fireEvent.change(gallery(), { target: { files: [firstFile, secondFile] } })
    fireEvent.click(screen.getByRole('button', { name: 'Envoyer 2 photos' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('groupe.jpg')
    expect(window.localStorage.getItem(storageKey)).toBe(JSON.stringify(['terrain', 'ancienne']))
    fireEvent.click(screen.getByRole('button', { name: 'Envoyer la photo' }))
    await waitFor(() => expect(window.localStorage.getItem(storageKey)).toBe(JSON.stringify(['groupe', 'terrain', 'ancienne'])))
    expect(teamPhotosApi.uploadTeamPhoto).toHaveBeenCalledTimes(3)
    expect(teamPhotosApi.uploadTeamPhoto).toHaveBeenLastCalledWith({ xTeamId: teamId, file: firstFile })
  })

  it('navigates saved photos and deletes only the selected photo after confirmation', async () => {
    window.localStorage.setItem(storageKey, JSON.stringify(['terrain', 'groupe']))
    renderDialog()

    fireEvent.click(screen.getByRole('button', { name: 'Photo suivante' }))
    expect(screen.getByText('Photo 2 sur 2')).toBeVisible()
    expect(await screen.findByRole('img', { name: 'Votre photo d’équipe' })).toBeVisible()
    expect(teamPhotosApi.previewUploadedTeamPhoto).toHaveBeenLastCalledWith({ teamId, xTeamPhotoId: 'groupe' })
    fireEvent.click(screen.getByRole('button', { name: 'Supprimer' }))
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }))
    expect(teamPhotosApi.deleteTeamPhoto).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Supprimer' }))
    fireEvent.click(screen.getByRole('button', { name: 'Confirmer la suppression' }))
    expect(await screen.findByText('Photo supprimée.')).toBeVisible()
    expect(teamPhotosApi.deleteTeamPhoto).toHaveBeenCalledWith({ xTeamId: teamId, photoId: 'groupe' })
    expect(window.localStorage.getItem(storageKey)).toBe(JSON.stringify(['terrain']))
    expect(screen.getByRole('img', { name: 'Votre photo d’équipe' })).toBeVisible()
  })

  it('does not request photos saved for another team', () => {
    window.localStorage.setItem(storageKey, JSON.stringify(['terrain', 'groupe']))
    renderDialog('lynx')

    expect(teamPhotosApi.previewUploadedTeamPhoto).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Galerie' })).toBeEnabled()
  })
})

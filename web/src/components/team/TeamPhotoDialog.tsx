import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react'
import AddAPhotoOutlinedIcon from '@mui/icons-material/AddAPhotoOutlined'
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import PhotoLibraryOutlinedIcon from '@mui/icons-material/PhotoLibraryOutlined'
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle,
  IconButton, Stack, Typography,
} from '@mui/material'
import useSWR from 'swr'
import { ResponseError } from '../../generated/api-client/runtime'
import { teamPhotosApi } from '../../services/apiClient'
import { readBrowserStorage, writeBrowserStorage } from '../../services/browserStorage'

const maxPhotoBytes = 10 * 1024 * 1024
const acceptedPhotos = 'image/jpeg,image/png,image/webp,.jpeg,.jpg,.png,.webp'
const getStatus = (error: unknown) => error instanceof ResponseError ? error.response.status : undefined

const uploadErrors: Record<number, string> = {
  400: 'L’image est illisible ou dépasse 25 mégapixels.',
  404: 'Cette équipe est introuvable.',
  413: 'La photo dépasse 10 Mio.',
  415: 'Format non pris en charge. Formats acceptés : JPEG, PNG et WebP.',
}

const readPhotoIds = (storageKey: string, fallback: string[] = []) =>
  readBrowserStorage(storageKey, fallback, (value) => {
    if (typeof value === 'string') return [value]
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : fallback
  })

const PhotoPreview = ({ photo, alt, thumbnail = false }: { photo: Blob; alt: string; thumbnail?: boolean }) => {
  const image = useRef<HTMLImageElement>(null)

  useEffect(() => {
    const element = image.current
    if (!element) return
    const url = URL.createObjectURL(photo)
    element.src = url
    return () => URL.revokeObjectURL(url)
  }, [photo])

  return (
    <Box
      component="img"
      ref={image}
      alt={alt}
      sx={{
        display: 'block',
        borderRadius: 2,
        ...(thumbnail
          ? { width: 48, height: 48, objectFit: 'cover', flexShrink: 0 }
          : { maxWidth: '100%', maxHeight: '42dvh', mx: 'auto' }),
      }}
    />
  )
}

export const TeamPhotoDialog = ({ teamId, onClose }: { teamId: string; onClose: () => void }) => {
  const storageKey = `team-photo:${teamId}`
  const titleId = useId()
  const gallery = useRef<HTMLInputElement>(null)
  const camera = useRef<HTMLInputElement>(null)
  const [photoIds, setPhotoIds] = useState(() => readPhotoIds(storageKey))
  const [activePhotoId, setActivePhotoId] = useState<string>()
  const [selectedPhotos, setSelectedPhotos] = useState<File[]>([])
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [operation, setOperation] = useState<'upload' | 'delete' | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [statusMessage, setStatusMessage] = useState('')
  const choosingPhotos = selectedPhotos.length > 0
  const photoId = activePhotoId ?? photoIds[0]
  const photoIndex = photoIds.indexOf(photoId)
  const preview = useSWR(
    photoId && !choosingPhotos ? ['team-photo-preview', teamId, photoId] as const : null,
    ([, id, xTeamPhotoId]) => teamPhotosApi.previewUploadedTeamPhoto({ teamId: id, xTeamPhotoId }),
    { shouldRetryOnError: false },
  )

  const clearMessages = () => {
    setErrors([])
    setStatusMessage('')
  }

  const selectPhotos = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (!files.length) return

    const valid: File[] = []
    const rejected: string[] = []
    for (const file of files) {
      if (file.size === 0) {
        rejected.push(`${file.name} · Le fichier est vide.`)
      } else if (file.size > maxPhotoBytes) {
        rejected.push(`${file.name} · ${uploadErrors[413]}`)
      } else {
        valid.push(file)
      }
    }

    setStatusMessage('')
    setErrors(rejected)
    setSelectedPhotos((current) => [...current, ...valid])
  }

  const savePhotoIds = (ids: string[]) => {
    writeBrowserStorage(storageKey, ids)
    setPhotoIds(ids)
  }

  const upload = async () => {
    if (!selectedPhotos.length || operation) return

    setOperation('upload')
    clearMessages()
    let knownIds = photoIds
    const failed: File[] = []
    const uploadMessages: string[] = []
    for (const file of selectedPhotos) {
      try {
        const photo = await teamPhotosApi.uploadTeamPhoto({ xTeamId: teamId, file })
        knownIds = [photo.id, ...readPhotoIds(storageKey, knownIds)]
        savePhotoIds(knownIds)
        setActivePhotoId(photo.id)
      } catch (error) {
        failed.push(file)
        const message = uploadErrors[getStatus(error) ?? 0] ?? 'L’envoi a échoué. Réessayez.'
        uploadMessages.push(`${file.name} · ${message}`)
      }
    }

    const sentCount = selectedPhotos.length - failed.length
    if (sentCount > 0) {
      setStatusMessage(sentCount === 1 ? 'Photo envoyée.' : `${sentCount} photos envoyées.`)
    }
    setSelectedPhotos(failed)
    setErrors(uploadMessages)
    setOperation(null)
  }

  const deletePhoto = async () => {
    if (!photoId || operation) return
    setOperation('delete')
    clearMessages()
    try {
      await teamPhotosApi.deleteTeamPhoto({ photoId, xTeamId: teamId })
    } catch (error) {
      if (getStatus(error) !== 404) {
        setErrors(['La suppression a échoué. Réessayez.'])
        return
      }
    } finally {
      setOperation(null)
    }

    void preview.mutate(undefined, { revalidate: false })
    savePhotoIds(readPhotoIds(storageKey, photoIds).filter((id) => id !== photoId))
    setActivePhotoId(undefined)
    setConfirmDelete(false)
    setStatusMessage('Photo supprimée.')
  }

  return (
    <Dialog open onClose={() => { if (!operation) onClose() }} aria-labelledby={titleId} fullWidth maxWidth="xs">
      <DialogTitle id={titleId}>Photos d’équipe</DialogTitle>
      <DialogContent>
        <Stack spacing={2} aria-busy={Boolean(operation)}>
          {errors.length > 0 && (
            <Alert severity="error">
              {errors.map((error, index) => <div key={index}>{error}</div>)}
            </Alert>
          )}
          {statusMessage && <Alert severity="success" role="status">{statusMessage}</Alert>}
          {!confirmDelete && (
            <>
              {!photoId && !choosingPhotos && (
                <DialogContentText>Ajoutez des photos de votre équipe. JPEG, PNG ou WebP, 10 Mio par photo.</DialogContentText>
              )}
              {choosingPhotos && (
                <Stack component="ul" spacing={1} sx={{ listStyle: 'none', p: 0, m: 0 }}>
                  {selectedPhotos.map((file, index) => (
                    <Stack component="li" key={index} direction="row" spacing={1} alignItems="center">
                      <PhotoPreview photo={file} alt="" thumbnail />
                      <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{file.name}</Typography>
                    </Stack>
                  ))}
                </Stack>
              )}
              <input ref={gallery} type="file" accept={acceptedPhotos} multiple onChange={selectPhotos} hidden />
              <input ref={camera} type="file" accept="image/*" capture="environment" onChange={selectPhotos} hidden />
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                <Button
                  variant="outlined"
                  startIcon={<PhotoLibraryOutlinedIcon />}
                  onClick={() => gallery.current?.click()}
                  disabled={Boolean(operation)}
                  sx={{ minHeight: 44 }}
                >
                  Galerie
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<AddAPhotoOutlinedIcon />}
                  onClick={() => camera.current?.click()}
                  disabled={Boolean(operation)}
                  sx={{ minHeight: 44 }}
                >
                  Appareil photo
                </Button>
              </Stack>
            </>
          )}
          {photoId && !choosingPhotos && (
            <>
              {photoIds.length > 1 && (
                <Stack direction="row" alignItems="center" justifyContent="space-between">
                  <IconButton
                    aria-label="Photo précédente"
                    onClick={() => setActivePhotoId(photoIds[photoIndex - 1])}
                    disabled={photoIndex <= 0 || confirmDelete || Boolean(operation)}
                    sx={{ width: 44, height: 44 }}
                  >
                    <ChevronLeftIcon />
                  </IconButton>
                  <Typography role="status">Photo {photoIndex + 1} sur {photoIds.length}</Typography>
                  <IconButton
                    aria-label="Photo suivante"
                    onClick={() => setActivePhotoId(photoIds[photoIndex + 1])}
                    disabled={photoIndex >= photoIds.length - 1 || confirmDelete || Boolean(operation)}
                    sx={{ width: 44, height: 44 }}
                  >
                    <ChevronRightIcon />
                  </IconButton>
                </Stack>
              )}
              {preview.data && <PhotoPreview photo={preview.data} alt="Votre photo d’équipe" />}
              {preview.isLoading && <DialogContentText role="status">Chargement de la photo…</DialogContentText>}
              {preview.error && (
                <Alert
                  severity="warning"
                  action={<Button color="inherit" onClick={() => void preview.mutate()}>Réessayer</Button>}
                >
                  Impossible d’afficher la photo.
                </Alert>
              )}
              {confirmDelete && <DialogContentText>Supprimer cette photo ?</DialogContentText>}
            </>
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap', px: 3, pb: 2 }}>
        <Button
          onClick={() => {
            if (!confirmDelete && !choosingPhotos) {
              onClose()
              return
            }
            setConfirmDelete(false)
            setSelectedPhotos([])
            clearMessages()
          }}
          disabled={Boolean(operation)}
          sx={{ minHeight: 44 }}
        >
          {confirmDelete || choosingPhotos ? 'Annuler' : 'Fermer'}
        </Button>
        {photoId && !choosingPhotos && (
          <Button
            color="error"
            variant={confirmDelete ? 'contained' : 'text'}
            onClick={confirmDelete ? deletePhoto : () => { clearMessages(); setConfirmDelete(true) }}
            loading={operation === 'delete'}
            sx={{ minHeight: 44 }}
          >
            {confirmDelete ? 'Confirmer la suppression' : 'Supprimer'}
          </Button>
        )}
        {choosingPhotos && (
          <Button variant="contained" onClick={upload} loading={operation === 'upload'} sx={{ minHeight: 44 }}>
            {selectedPhotos.length === 1 ? 'Envoyer la photo' : `Envoyer ${selectedPhotos.length} photos`}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  )
}

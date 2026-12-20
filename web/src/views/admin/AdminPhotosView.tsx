import { useId, useState } from 'react'
import BrokenImageOutlinedIcon from '@mui/icons-material/BrokenImageOutlined'
import CloseIcon from '@mui/icons-material/Close'
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined'
import FullscreenIcon from '@mui/icons-material/Fullscreen'
import PhotoLibraryOutlinedIcon from '@mui/icons-material/PhotoLibraryOutlined'
import RefreshIcon from '@mui/icons-material/Refresh'
import {
  Alert, Box, Button, Card, CardContent, CircularProgress, Dialog,
  DialogActions, DialogContent, DialogTitle, IconButton, Stack, Tooltip, Typography,
} from '@mui/material'
import useSWR from 'swr'
import { AdminSearchField } from '../../components/admin/AdminSearchField'
import { DeleteButton } from '../../components/admin/DeleteButton'
import { normalizeSearchValue } from '../../components/admin/normalizeSearchValue'
import { PageTitle } from '../../components/shared/PageTitle'
import type { TeamPhoto } from '../../generated/api-client'
import { ResponseError } from '../../generated/api-client/runtime'
import { teamPhotosApi } from '../../services/apiClient'

const photoDate = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })
const photoExtensions: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

const photoFileName = ({ teamName, id, contentType }: TeamPhoto) => {
  const team = normalizeSearchValue(teamName).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)
  const extension = photoExtensions[contentType]
  return `${team || 'photo-equipe'}-${id}${extension ? `.${extension}` : ''}`
}

const PhotoImage = ({ photo, enlarged = false }: { photo: TeamPhoto; enlarged?: boolean }) => {
  const [unavailable, setUnavailable] = useState(false)

  if (unavailable) {
    return (
      <Stack alignItems="center" justifyContent="center" spacing={1} sx={{ height: '100%', color: 'text.secondary' }}>
        <BrokenImageOutlinedIcon />
        <Typography variant="body2">Photo indisponible</Typography>
      </Stack>
    )
  }

  return (
    <Box
      component="img"
      src={photo.url}
      alt={enlarged ? `Photo de l’équipe ${photo.teamName}` : ''}
      loading={enlarged ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setUnavailable(true)}
      sx={{ display: 'block', width: '100%', height: '100%', objectFit: 'contain' }}
    />
  )
}

export const AdminPhotosView = () => {
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string>()
  const [deletedPhoto, setDeletedPhoto] = useState(false)
  const titleId = useId()
  const { data: photos, isLoading, isValidating, error, mutate } = useSWR(
    '/api/team-photos',
    () => teamPhotosApi.listTeamPhotos(),
  )
  const search = normalizeSearchValue(query.trim())
  const filteredPhotos = (photos ?? []).filter(({ teamName }) => normalizeSearchValue(teamName).includes(search))
  const selectedPhoto = error ? undefined : photos?.find(({ id }) => id === selectedId)

  const deletePhoto = async ({ id, teamId }: TeamPhoto) => {
    try {
      await teamPhotosApi.deleteTeamPhoto({ photoId: id, xTeamId: teamId })
    } catch (error) {
      if (!(error instanceof ResponseError) || error.response.status !== 404) throw error
    }

    await mutate((current) => current?.filter((photo) => photo.id !== id), { revalidate: false })
    setSelectedId((current) => current === id ? undefined : current)
    setDeletedPhoto(true)
  }

  return (
    <Stack spacing={2.5}>
      <PageTitle
        title="Photos des équipes"
        icon={<PhotoLibraryOutlinedIcon />}
        count={error ? undefined : photos?.length}
      />

      <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
        {!error && photos && photos.length > 0 && (
          <Box sx={{ flex: 1, maxWidth: 420, minWidth: 0 }}>
            <AdminSearchField
              label="Rechercher une équipe"
              value={query}
              onChange={setQuery}
              count={filteredPhotos.length}
              total={photos.length}
            />
          </Box>
        )}
        <Button
          aria-label="Actualiser"
          onClick={() => void mutate()}
          disabled={isValidating}
          sx={{ minHeight: 44, minWidth: 44, ml: 'auto', gap: 1, textTransform: 'none' }}
        >
          <RefreshIcon fontSize="small" />
          <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>Actualiser</Box>
        </Button>
      </Stack>

      {isLoading && (
        <Stack alignItems="center" justifyContent="center" sx={{ minHeight: 240 }}>
          <CircularProgress aria-label="Chargement des photos" />
        </Stack>
      )}

      {deletedPhoto && <Alert severity="success" role="status" onClose={() => setDeletedPhoto(false)}>Photo supprimée.</Alert>}

      {error && <Alert severity="error">Impossible de charger les photos des équipes. Réessayez.</Alert>}

      {!error && photos?.length === 0 && <Alert severity="info">Aucune photo envoyée pour le moment.</Alert>}

      {!error && photos && photos.length > 0 && (
        filteredPhotos.length === 0 ? (
          <Alert severity="info">Aucune photo pour cette recherche.</Alert>
        ) : (
          <Box
            component="ul"
            sx={{
              display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
              gap: 2, p: 0, m: 0, listStyle: 'none',
            }}
          >
            {filteredPhotos.map((photo) => (
              <Card
                key={photo.id}
                component="li"
                variant="outlined"
                sx={{ borderRadius: 3, display: 'flex', flexDirection: 'column', position: 'relative' }}
              >
                <Box sx={{ aspectRatio: '4 / 3', bgcolor: 'action.hover', position: 'relative' }}>
                  <Box sx={{ position: 'absolute', inset: 0 }}>
                    <PhotoImage photo={photo} />
                  </Box>
                </Box>
                <CardContent sx={{
                  flex: 1, display: 'flex', alignItems: 'center', gap: 1, py: 1, pl: 1.5, pr: 1,
                  '&:last-child': { pb: 1 },
                }}>
                  <Box sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
                    <Typography fontWeight={750}>{photo.teamName}</Typography>
                    <Typography component="time" dateTime={photo.createdAt.toISOString()} variant="body2" color="text.secondary">
                      {photoDate.format(photo.createdAt)}
                    </Typography>
                  </Box>
                  <Stack
                    direction="row"
                    alignItems="center"
                    sx={{ flexShrink: 0, '& .MuiIconButton-root': { width: 44, height: 44 } }}
                  >
                    <Tooltip title="Agrandir la photo">
                      <IconButton
                        aria-label={`Agrandir la photo de l’équipe ${photo.teamName}`}
                        aria-haspopup="dialog"
                        onClick={() => setSelectedId(photo.id)}
                        disableRipple
                        sx={{
                          // The preview button also covers the thumbnail. The shortcuts sit above it.
                          position: 'static',
                          '&::after': { content: '""', position: 'absolute', inset: 0 },
                          '&.Mui-focusVisible': { outline: '2px solid currentColor', outlineOffset: -2 },
                        }}
                      >
                        <FullscreenIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Télécharger la photo">
                      <IconButton
                        component="a"
                        href={photo.url}
                        download={photoFileName(photo)}
                        aria-label="Télécharger la photo"
                        sx={{ zIndex: 1 }}
                      >
                        <DownloadOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Box sx={{ position: 'relative', zIndex: 1 }}>
                      <DeleteButton
                        ariaLabel="Supprimer la photo"
                        iconTooltip="Supprimer la photo"
                        onConfirm={() => deletePhoto(photo)}
                      />
                    </Box>
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Box>
        )
      )}

      <Dialog
        open={Boolean(selectedPhoto)}
        onClose={() => setSelectedId(undefined)}
        aria-labelledby={titleId}
        fullScreen
      >
        {selectedPhoto && (
          <>
            <DialogTitle id={titleId} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
              <Box component="span" sx={{ overflowWrap: 'anywhere' }}>{selectedPhoto.teamName}</Box>
              <IconButton
                aria-label="Fermer la photo"
                onClick={() => setSelectedId(undefined)}
                sx={{ width: 44, height: 44, flexShrink: 0 }}
              >
                <CloseIcon />
              </IconButton>
            </DialogTitle>
            <DialogContent sx={{ minHeight: 0, bgcolor: 'action.hover', display: 'grid', p: { xs: 1, sm: 2 } }}>
              <Box sx={{ minHeight: 0, minWidth: 0 }}>
                <PhotoImage key={selectedPhoto.id} photo={selectedPhoto} enlarged />
              </Box>
            </DialogContent>
            <DialogActions sx={{ flexWrap: 'wrap', px: 2, pb: 'max(8px, env(safe-area-inset-bottom))' }}>
              <Button
                component="a"
                href={selectedPhoto.url}
                download={photoFileName(selectedPhoto)}
                startIcon={<DownloadOutlinedIcon />}
                sx={{ minHeight: 44, textTransform: 'none' }}
              >
                Télécharger
              </Button>
              <DeleteButton
                label="Supprimer"
                ariaLabel="Supprimer la photo"
                onConfirm={() => deletePhoto(selectedPhoto)}
              />
            </DialogActions>
          </>
        )}
      </Dialog>
    </Stack>
  )
}

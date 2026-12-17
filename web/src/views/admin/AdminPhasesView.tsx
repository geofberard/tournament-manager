import { useRef, useState } from 'react'
import {
  Alert,
  Button,
  CircularProgress,
  Drawer,
  Stack,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined'
import AddIcon from '@mui/icons-material/Add'
import { useSWRConfig } from 'swr'
import { AdminPageTitle } from '../../components/admin/AdminPageTitle'
import { ManagePhaseForm } from '../../components/admin/ManagePhaseForm'
import { PhaseTreeRoot } from '../../components/admin/PhaseTreeRoot'
import { usePhaseTree } from '../../hooks/usePhaseTree'
import { createPhase, deletePhase, updatePhase, type Phase, type PhasePayload } from '../../services/phasesService'

type PhaseDrawerMode = 'idle' | 'create' | 'update'

const emptyPhaseForm: PhasePayload = {
  details: '',
  name: '',
  order: 1,
  parentId: undefined,
  type: undefined,
}

const toPhasePayload = (phase: Phase): PhasePayload => ({
  details: phase.details ?? '',
  name: phase.name,
  order: phase.order,
  parentId: phase.parentId,
  type: phase.type,
})

export const AdminPhasesView = () => {
  const { phases, phaseTree, isLoading, errorMessage } = usePhaseTree()
  const { mutate } = useSWRConfig()
  const [drawerMode, setDrawerMode] = useState<PhaseDrawerMode>('idle')
  const [selectedPhase, setSelectedPhase] = useState<Phase | null>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))

  const closeDrawer = () => {
    setDrawerMode('idle')
    setSelectedPhase(null)
  }

  const openCreateDrawer = (parent?: Phase) => {
    setSelectedPhase(parent ?? null)
    setDrawerMode('create')
  }

  const openUpdateDrawer = (phase: Phase) => {
    setSelectedPhase(phase)
    setDrawerMode('update')
  }

  const saveCreatedPhase = async (phasePayload: PhasePayload) => {
    const newPhase = await createPhase(phasePayload)
    await mutate('/api/phases', (currentPhases: Phase[] | undefined) => [...(currentPhases ?? []), newPhase], {
      revalidate: false,
    })
    closeDrawer()
  }

  const saveUpdatedPhase = async (phasePayload: PhasePayload) => {
    if (!selectedPhase) {
      return
    }

    const updatedPhase = await updatePhase(selectedPhase.id, phasePayload)
    await mutate(
      '/api/phases',
      (currentPhases: Phase[] | undefined) =>
        (currentPhases ?? []).map((phase) => (phase.id === updatedPhase.id ? updatedPhase : phase)),
      { revalidate: false },
    )
    closeDrawer()
  }

  const deleteSelectedPhase = async (phase: Phase) => {
    await deletePhase(phase.id)
    await mutate(
      '/api/phases',
      (currentPhases: Phase[] | undefined) =>
        (currentPhases ?? []).filter((currentPhase) => currentPhase.id !== phase.id),
      { revalidate: false },
    )
  }

  return (
    <Stack spacing={3}>
      <AdminPageTitle
        title="Phases"
        icon={<AccountTreeOutlinedIcon />}
        count={isLoading || errorMessage ? undefined : phases.length}
        actions={
          <Button
            aria-label="Ajouter une phase"
            disableElevation
            variant="contained"
            startIcon={<AddIcon color="secondary" />}
            onClick={() => openCreateDrawer()}
            sx={{ borderRadius: 999, textTransform: 'none', fontWeight: 700, px: { xs: 1.5, sm: 2.25 }, minHeight: 42 }}
          >
            Ajouter
          </Button>
        }
      />

      {errorMessage ? <Alert severity="error">{errorMessage}</Alert> : null}

      {isLoading ? (
        <Stack alignItems="center" justifyContent="center" sx={{ minHeight: 240 }}>
          <CircularProgress />
        </Stack>
      ) : phaseTree.length === 0 ? (
        <Alert severity="info">Aucune phase disponible.</Alert>
      ) : (
        <PhaseTreeRoot
          nodes={phaseTree}
          onAddChild={openCreateDrawer}
          onDelete={deleteSelectedPhase}
          onEdit={openUpdateDrawer}
        />
      )}

      <Drawer
        anchor={isMobile ? 'bottom' : 'right'}
        onClose={closeDrawer}
        open={drawerMode !== 'idle'}
        slotProps={{
          transition: {
            onEntered: (panel) => {
              // Leave focus alone if the user already picked a field during the transition.
              if (panel === document.activeElement) nameInputRef.current?.focus()
            },
          },
        }}
        PaperProps={{
          sx: {
            borderTopLeftRadius: { xs: 8, sm: 0 },
            borderTopRightRadius: { xs: 8, sm: 0 },
            height: { xs: '88vh', sm: '100%' },
            width: { xs: '100%', sm: 520 },
          },
        }}
      >
        {drawerMode === 'create' ? (
          <ManagePhaseForm
            nameInputRef={nameInputRef}
            initialValue={{ ...emptyPhaseForm, parentId: selectedPhase?.id }}
            onClose={closeDrawer}
            onSubmit={saveCreatedPhase}
            titleLabel="Nouvelle phase"
          />
        ) : null}
        {drawerMode === 'update' && selectedPhase ? (
          <ManagePhaseForm
            nameInputRef={nameInputRef}
            currentPhaseId={selectedPhase.id}
            initialValue={toPhasePayload(selectedPhase)}
            onClose={closeDrawer}
            onSubmit={saveUpdatedPhase}
            titleLabel="Modifier la phase"
          />
        ) : null}
      </Drawer>
    </Stack>
  )
}

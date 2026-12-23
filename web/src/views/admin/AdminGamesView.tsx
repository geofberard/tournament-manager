import {
  Alert,
  Button,
  ListItemIcon,
  Menu,
  MenuItem,
  CircularProgress,
  Drawer,
  Stack,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import DashboardCustomizeIcon from '@mui/icons-material/DashboardCustomize'
import PlaylistAddIcon from '@mui/icons-material/PlaylistAdd'
import SportsVolleyballIcon from '@mui/icons-material/SportsVolleyball'
import { useCallback, useState } from 'react'
import { useSWRConfig } from 'swr'
import { PageTitle } from '../../components/shared/PageTitle'
import { AdminGamesFilters } from '../../components/admin/AdminGamesFilters'
import { useAdminGamesPreferences } from '../../hooks/useAdminGamesPreferences'
import { AdminGamesTable } from '../../components/admin/AdminGamesTable'
import { BulkUpdateGamesForm } from '../../components/admin/BulkUpdateGamesForm'
import { CreateMultiPoolGamesForm } from '../../components/admin/CreateMultiPoolGamesForm'
import { CreatePoolGamesForm } from '../../components/admin/CreatePoolGamesForm'
import { ManageGameForm } from '../../components/admin/ManageGameForm'
import { useGames } from '../../hooks/useGames'
import { usePhaseTree } from '../../hooks/usePhaseTree'
import { useTeams } from '../../hooks/useTeams'
import { getGameContestantChoices } from '../../services/gameContestants'
import { UserFacingError } from '../../services/apiError'
import { sortGamesByPosition } from '../../services/gameOrdering'
import {
  bulkUpdateGames,
  generateMultiPoolGames,
  generatePoolGames,
  createGame,
  deleteGame,
  deleteGameScore,
  updateGame,
  upsertGameScore,
  type Game,
  type BulkGameChanges,
  type GamePayload,
  type MultiPoolGamesPayload,
  type PoolGamesPayload,
} from '../../services/gamesService'

type CreateDrawerMode = 'create' | 'generate-pool-games' | 'generate-multi-pool-games'
type GameDrawerMode = 'idle' | CreateDrawerMode | 'bulk-update' | 'update'

const emptyGameForm = (): GamePayload => ({
  contestants: [],
  court: '',
  phaseId: '',
  pointsByTeam: null,
  refereeId: undefined,
  time: undefined,
})

const emptyPoolGamesForm = (): PoolGamesPayload => ({
  assignReferees: false,
  breakDurationMinutes: 5,
  court: '',
  gameDurationMinutes: 15,
  name: '',
  parentPhaseId: '',
  startTime: undefined,
  teamIds: new Set(),
})

const toGamePayload = (game: Game): GamePayload => ({
  contestants: getGameContestantChoices(game),
  court: game.court,
  phaseId: game.phase.id,
  pointsByTeam:
    game.score?.pointsByTeam && Object.keys(game.score.pointsByTeam).length > 0
      ? { ...game.score.pointsByTeam }
      : null,
  refereeId: game.referee?.id,
  time: game.time ?? undefined,
})

export const AdminGamesView = () => {
  const { games, isLoading, errorMessage } = useGames()
  const { filters, filteredGames, setFilters, grid } = useAdminGamesPreferences(games)
  const [columnsContainer, setColumnsContainer] = useState<HTMLDivElement | null>(null)
  const [addAnchor, setAddAnchor] = useState<HTMLElement | null>(null)
  const { phases } = usePhaseTree()
  const { teams } = useTeams()
  const { mutate } = useSWRConfig()
  const [drawerMode, setDrawerMode] = useState<GameDrawerMode>('idle')
  const [selectedGame, setSelectedGame] = useState<Game | null>(null)
  const [selectedGameIds, setSelectedGameIds] = useState<Set<string>>(new Set())
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const saveGameScore = useCallback(
    async (game: Game, pointsByTeam: Record<string, number>) => {
      const score = await upsertGameScore(game.id, pointsByTeam)

      await mutate(
        '/api/games',
        (currentGames: Game[] | undefined) =>
          sortGamesByPosition(
            (currentGames ?? []).map((currentGame) =>
              currentGame.id === game.id
                ? {
                    ...currentGame,
                    score,
                    status: 'completed',
                  }
                : currentGame,
            ),
          ),
        { revalidate: false },
      )
    },
    [mutate],
  )

  const closeDrawer = () => {
    setDrawerMode('idle')
    setSelectedGame(null)
  }

  const openCreateDrawer = (mode: CreateDrawerMode) => {
    setAddAnchor(null)
    setSelectedGame(null)
    setDrawerMode(mode)
  }

  const openUpdateDrawer = (game: Game) => {
    setSelectedGame(game)
    setDrawerMode('update')
  }

  const openBulkUpdateDrawer = () => {
    setSelectedGame(null)
    setDrawerMode('bulk-update')
  }

  const saveCreatedGame = async (gamePayload: GamePayload) => {
    const newGame = await createGame(gamePayload)
    const score = gamePayload.pointsByTeam
      ? await upsertGameScore(newGame.id, gamePayload.pointsByTeam)
      : null
    const createdGame = score ? { ...newGame, score, status: 'completed' as const } : newGame

    await mutate(
      '/api/games',
      (currentGames: Game[] | undefined) => sortGamesByPosition([...(currentGames ?? []), createdGame]),
      { revalidate: false },
    )
    closeDrawer()
  }

  const appendCreatedGames = (createdGames: Game[]) =>
    mutate(
      '/api/games',
      (currentGames: Game[] | undefined) => sortGamesByPosition([...(currentGames ?? []), ...createdGames]),
      { revalidate: false },
    )

  const completePoolCreation = async (createdGames: Game[]) => {
    await Promise.all([appendCreatedGames(createdGames), mutate('/api/phases')])
    closeDrawer()
  }

  const saveCreatedPoolGames = async (payload: PoolGamesPayload) => {
    await completePoolCreation(await generatePoolGames(payload))
  }

  const saveCreatedMultiPoolGames = async (payload: MultiPoolGamesPayload) => {
    await completePoolCreation(await generateMultiPoolGames(payload))
  }

  const saveUpdatedGame = async (gamePayload: GamePayload) => {
    if (!selectedGame) {
      return
    }

    const updatedGame = await updateGame(selectedGame.id, gamePayload)
    let score = updatedGame.score

    if (gamePayload.pointsByTeam) {
      score = await upsertGameScore(selectedGame.id, gamePayload.pointsByTeam)
    } else if (selectedGame.score?.pointsByTeam && Object.keys(selectedGame.score.pointsByTeam).length > 0) {
      await deleteGameScore(selectedGame.id)
      score = { pointsByTeam: {} }
    }

    const gameWithScore: Game = {
      ...updatedGame,
      score,
      status: gamePayload.pointsByTeam ? 'completed' : 'scheduled',
    }

    await mutate(
      '/api/games',
      (currentGames: Game[] | undefined) =>
        sortGamesByPosition((currentGames ?? []).map((game) => (game.id === gameWithScore.id ? gameWithScore : game))),
      { revalidate: false },
    )
    closeDrawer()
  }

  const saveBulkUpdatedGames = async (changes: BulkGameChanges) => {
    const updatedGames = await bulkUpdateGames(selectedGameIds, changes)
    const updatedGamesById = new Map(updatedGames.map((game) => [game.id, game]))

    await mutate(
      '/api/games',
      (currentGames: Game[] | undefined) =>
        sortGamesByPosition((currentGames ?? []).map((game) => updatedGamesById.get(game.id) ?? game)),
      { revalidate: false },
    )
    setSelectedGameIds(new Set())
    closeDrawer()
  }

  const deleteSelectedGames = async () => {
    const gameIds = Array.from(selectedGameIds)
    const deletionResults = await Promise.allSettled(gameIds.map((gameId) => deleteGame(gameId)))
    const deletedGameIds = new Set(
      gameIds.filter((_gameId, index) => deletionResults[index].status === 'fulfilled'),
    )
    const failedGameIds = new Set(
      gameIds.filter((_gameId, index) => deletionResults[index].status === 'rejected'),
    )

    if (deletedGameIds.size > 0) {
      await mutate(
        '/api/games',
        (currentGames: Game[] | undefined) =>
          (currentGames ?? []).filter((game) => !deletedGameIds.has(game.id)),
        { revalidate: false },
      )
    }

    setSelectedGameIds(failedGameIds)

    if (selectedGame && deletedGameIds.has(selectedGame.id)) {
      closeDrawer()
    }

    if (failedGameIds.size > 0) {
      const blocked = deletionResults.find((result) =>
        result.status === 'rejected' && result.reason instanceof UserFacingError)
      throw blocked?.status === 'rejected' ? blocked.reason : new Error('La suppression de certains matchs a échoué.')
    }
  }

  return (
    <Stack spacing={3}>
      <PageTitle
        title="Matchs"
        icon={<SportsVolleyballIcon />}
        count={isLoading || errorMessage ? undefined : games.length}
        actions={
          <Button
            aria-label="Ajouter des matchs"
            aria-haspopup="menu"
            aria-expanded={Boolean(addAnchor)}
            disableElevation
            disabled={phases.length === 0 || teams.length < 2}
            variant="contained"
            startIcon={<AddIcon color="secondary" />}
            onClick={(event) => setAddAnchor(event.currentTarget)}
            sx={{ borderRadius: 999, textTransform: 'none', fontWeight: 700, px: { xs: 1.5, sm: 2.25 }, minHeight: 42 }}
          >
            Ajouter
          </Button>
        }
      />
      <Menu
        anchorEl={addAnchor}
        open={Boolean(addAnchor)}
        onClose={() => setAddAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { mt: 1, borderRadius: 3 } } }}
      >
        <MenuItem onClick={() => openCreateDrawer('create')}>
          <ListItemIcon><AddIcon fontSize="small" /></ListItemIcon>
          Créer un match
        </MenuItem>
        <MenuItem onClick={() => openCreateDrawer('generate-pool-games')}>
          <ListItemIcon><PlaylistAddIcon fontSize="small" /></ListItemIcon>
          Créer une poule
        </MenuItem>
        <MenuItem onClick={() => openCreateDrawer('generate-multi-pool-games')}>
          <ListItemIcon><DashboardCustomizeIcon fontSize="small" /></ListItemIcon>
          Créer plusieurs poules
        </MenuItem>
      </Menu>

      {errorMessage ? <Alert severity="error">{errorMessage}</Alert> : null}

      {isLoading ? (
        <Stack alignItems="center" justifyContent="center" sx={{ minHeight: 240 }}>
          <CircularProgress />
        </Stack>
      ) : (
        <>
          <AdminGamesFilters
            columnsContainerRef={setColumnsContainer}
            games={games}
            phases={phases}
            teams={teams}
            isMobile={isMobile}
            filters={filters}
            onChange={setFilters}
            count={filteredGames.length}
          />
          <AdminGamesTable
            columnsContainer={columnsContainer}
            games={filteredGames}
            grid={grid}
            onBulkDelete={deleteSelectedGames}
            onBulkEdit={openBulkUpdateDrawer}
            onGameClick={openUpdateDrawer}
            onScoreSave={saveGameScore}
            onSelectionChange={setSelectedGameIds}
            selectedGameIds={selectedGameIds}
          />
        </>
      )}

      <Drawer
        anchor={isMobile ? 'bottom' : 'right'}
        onClose={closeDrawer}
        open={drawerMode !== 'idle'}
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
          <ManageGameForm
            initialValue={emptyGameForm()}
            sourceGames={games}
            isUpdate={false}
            onClose={closeDrawer}
            onSubmit={saveCreatedGame}
            teams={teams}
            titleLabel="Nouveau match"
          />
        ) : null}
        {drawerMode === 'generate-pool-games' ? (
          <CreatePoolGamesForm
            initialValue={emptyPoolGamesForm()}
            onClose={closeDrawer}
            onSubmit={saveCreatedPoolGames}
            phases={phases}
            teams={teams}
          />
        ) : null}
        {drawerMode === 'generate-multi-pool-games' ? (
          <CreateMultiPoolGamesForm
            onClose={closeDrawer}
            onSubmit={saveCreatedMultiPoolGames}
            phases={phases}
            teams={teams}
          />
        ) : null}
        {drawerMode === 'update' && selectedGame ? (
          <ManageGameForm
            initialValue={toGamePayload(selectedGame)}
            sourceGames={games.filter((game) => game.id !== selectedGame.id)}
            isUpdate
            onClose={closeDrawer}
            onSubmit={saveUpdatedGame}
            teams={teams}
            titleLabel="Modifier le match"
          />
        ) : null}
        {drawerMode === 'bulk-update' ? (
          <BulkUpdateGamesForm
            gameCount={selectedGameIds.size}
            onClose={closeDrawer}
            onSubmit={saveBulkUpdatedGames}
            teams={teams}
          />
        ) : null}
      </Drawer>
    </Stack>
  )
}

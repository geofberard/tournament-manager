package com.gberard.tournament.domain.service;

import com.gberard.tournament.domain.model.ContestantSlot;
import com.gberard.tournament.domain.model.Game;
import com.gberard.tournament.domain.model.GameBuilder;
import com.gberard.tournament.domain.model.Phase;
import com.gberard.tournament.domain.model.PhaseType;
import com.gberard.tournament.domain.model.Team;
import com.gberard.tournament.domain.port.input.GenerateMultiPoolGamesUseCase.Command;
import com.gberard.tournament.domain.port.input.GenerateMultiPoolGamesUseCase.Pool;
import com.gberard.tournament.domain.port.input.GeneratePoolGamesUseCase;
import com.gberard.tournament.domain.port.output.GameRepository;
import com.gberard.tournament.domain.port.output.PhaseRepository;
import com.gberard.tournament.domain.port.output.TeamRepository;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.MethodSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.catchThrowable;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class GeneratePoolGamesServiceTest {

    private static final Phase PARENT = new Phase("parent", "Poules", null, 1, PhaseType.POOL);
    private static final Pool POOL_A = new Pool("Poule A", "Terrain 1");
    private static final Pool POOL_B = new Pool("Poule B", "Terrain 2");
    private static final List<Pool> POOLS = List.of(POOL_A, POOL_B);
    private static final Team TEAM_A = new Team("a", "A");
    private static final Team TEAM_B = new Team("b", "B");
    private static final Team TEAM_C = new Team("c", "C");
    private static final Team TEAM_D = new Team("d", "D");
    private static final List<Team> TEAMS = List.of(TEAM_A, TEAM_B, TEAM_C, TEAM_D);
    private static final List<String> TEAM_IDS = TEAMS.stream().map(Team::id).toList();
    private static final LocalDateTime START = LocalDateTime.of(2026, 6, 20, 9, 0);
    private static final Duration MATCH = Duration.ofMinutes(12);
    private static final Duration BREAK = Duration.ofMinutes(3);

    @Mock
    private PhaseRepository phaseRepository;

    @Mock
    private TeamRepository teamRepository;

    @Mock
    private GameRepository gameRepository;

    @Mock
    private PoolGamePlanningService poolGamePlanningService;

    @Mock
    private TeamOrderRandomizer teamOrderRandomizer;

    @InjectMocks
    private GeneratePoolGamesService service;

    @Test
    void shouldCreateOnePoolAndPersistItsPlannedGames() {
        // GIVEN
        var teams = List.of(TEAM_C, TEAM_A, TEAM_B);
        var teamIds = new LinkedHashSet<>(List.of(TEAM_C.id(), TEAM_A.id(), TEAM_B.id()));
        var startTime = LocalDateTime.parse("2026-06-20T09:00:00");
        var gameDuration = Duration.ofMinutes(12);
        var breakDuration = Duration.ofMinutes(3);
        var command = new GeneratePoolGamesUseCase.Command("parent", " Poule A ", startTime, gameDuration, breakDuration,
                " Terrain 1 ", teamIds, true);

        var parent = PARENT;
        var existing = poolPhase("existing", "Poule B", 5);
        var savedPool = poolPhase("new-pool", "Poule A", 6);
        var plannedGame = GameBuilder.newBuilder().phase(savedPool).court("Terrain 1")
                .contestants(teams.subList(0, 2).stream().map(team -> new ContestantSlot(team, null)).toList()).build();
        var savedGame = GameBuilder.from(plannedGame).id("game-1").build();
        when(phaseRepository.findByIdForUpdate(parent.id())).thenReturn(Optional.of(parent));
        when(phaseRepository.findByParentId(parent.id())).thenReturn(List.of(existing));
        teams.forEach(team -> when(teamRepository.findById(team.id())).thenReturn(Optional.of(team)));
        when(phaseRepository.save(poolPhase(null, "Poule A", 6))).thenReturn(savedPool);
        when(poolGamePlanningService.plan(savedPool, teams, startTime, gameDuration, breakDuration, "Terrain 1", true))
                .thenReturn(List.of(plannedGame));
        when(gameRepository.save(plannedGame)).thenReturn(savedGame);

        // WHEN / THEN
        assertThat(service.generate(command)).containsExactly(savedGame);
    }

    @Test
    void shouldRejectInvalidSchedulingBeforeCreatingThePool() {
        // GIVEN
        var command = new GeneratePoolGamesUseCase.Command("parent", "Poule A", LocalDateTime.parse("2026-06-20T09:00:00"),
                null, Duration.ofMinutes(3), "Terrain 1", Set.of(TEAM_A.id(), TEAM_B.id()), false);

        // WHEN / THEN
        assertThatThrownBy(() -> service.generate(command))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("Match and break durations are required when startTime is provided");
        verifyNoInteractions(phaseRepository, teamRepository, poolGamePlanningService, gameRepository);
    }

    @Test
    void shouldAssignTeamsInRequestOrderWhenRandomizationIsOff() {
        // GIVEN
        Command command = command(TEAM_IDS, false, 2, false, POOLS);
        stubParentAndTeams(TEAMS);
        Phase first = stubPhaseCreation(POOL_A, 1, "pool-a");
        Phase second = stubPhaseCreation(POOL_B, 2, "pool-b");

        // WHEN
        service.generate(command);

        // THEN
        verify(poolGamePlanningService).plan(first, List.of(TEAM_A, TEAM_B), null, null, null, POOL_A.court(), false);
        verify(poolGamePlanningService).plan(second, List.of(TEAM_C, TEAM_D), null, null, null, POOL_B.court(), false);
        verifyNoInteractions(teamOrderRandomizer);
    }

    @Test
    void shouldShuffleAllTeamsBeforeAssigningThemToPools() {
        // GIVEN
        Command command = command(TEAM_IDS, true, 2, false, POOLS);
        stubParentAndTeams(TEAMS);
        Phase first = stubPhaseCreation(POOL_A, 1, "pool-a");
        Phase second = stubPhaseCreation(POOL_B, 2, "pool-b");
        when(teamOrderRandomizer.shuffle(TEAMS)).thenReturn(List.of(TEAM_C, TEAM_A, TEAM_D, TEAM_B));

        // WHEN
        service.generate(command);

        // THEN
        verify(poolGamePlanningService).plan(first, List.of(TEAM_C, TEAM_A), null, null, null, POOL_A.court(), false);
        verify(poolGamePlanningService).plan(second, List.of(TEAM_D, TEAM_B), null, null, null, POOL_B.court(), false);
    }

    @Test
    void shouldAppendNewPoolsAfterExistingChildPhases() {
        // GIVEN
        Command command = command(TEAM_IDS, false, 2, false, POOLS);
        stubParentAndTeams(TEAMS);
        when(phaseRepository.findByParentId(PARENT.id())).thenReturn(List.of(poolPhase("existing", "Poule existante", 5)));
        stubPhaseCreation(POOL_A, 6, "pool-a");
        stubPhaseCreation(POOL_B, 7, "pool-b");

        // WHEN
        service.generate(command);

        // THEN
        verify(phaseRepository).save(poolPhase(null, POOL_A.name(), 6));
        verify(phaseRepository).save(poolPhase(null, POOL_B.name(), 7));
    }

    @ParameterizedTest
    @CsvSource(useHeadersInDisplayName = true, textBlock = """
            start, matchDuration, breakDuration, assignReferees
            false, false, false, false
            false, false, false, true
            false, false, true,  false
            false, false, true,  true
            false, true,  false, false
            false, true,  false, true
            false, true,  true,  false
            false, true,  true,  true
            true,  true,  true,  false
            true,  true,  true,  true
            """)
    void shouldPassValidTimingAndRefereeOptionsToThePoolPlanner(
            boolean hasStart, boolean hasMatchDuration, boolean hasBreakDuration, boolean assignReferees
    ) {
        // GIVEN
        LocalDateTime start = hasStart ? START : null;
        Duration match = hasMatchDuration ? MATCH : null;
        Duration pause = hasBreakDuration ? BREAK : null;
        Command command = new Command(PARENT.id(), start, match, pause, TEAM_IDS, false, 4, assignReferees, List.of(POOL_A));
        stubParentAndTeams(TEAMS);
        Phase phase = stubPhaseCreation(POOL_A, 1, "pool-a");

        // WHEN
        service.generate(command);

        // THEN
        verify(poolGamePlanningService).plan(phase, TEAMS, start, match, pause, POOL_A.court(), assignReferees);
    }

    @ParameterizedTest
    @CsvSource(useHeadersInDisplayName = true, textBlock = """
            matchDuration, breakDuration, assignReferees
            false, false, false
            false, false, true
            false, true,  false
            false, true,  true
            true,  false, false
            true,  false, true
            """)
    void shouldRejectAStartTimeWithMissingDurations(
            boolean hasMatchDuration, boolean hasBreakDuration, boolean assignReferees
    ) {
        // GIVEN
        Duration match = hasMatchDuration ? MATCH : null;
        Duration pause = hasBreakDuration ? BREAK : null;
        Command command = new Command(PARENT.id(), START, match, pause, TEAM_IDS, false, 4, assignReferees, List.of(POOL_A));

        // WHEN
        Throwable error = catchThrowable(() -> service.generate(command));

        // THEN
        assertThat(error).isInstanceOf(IllegalArgumentException.class)
                .hasMessage("Match and break durations are required when startTime is provided");
        verifyNoInteractions(phaseRepository, teamRepository, poolGamePlanningService, gameRepository);
    }

    @Test
    void shouldReturnThePersistedGames() {
        // GIVEN
        List<Team> teams = List.of(TEAM_A, TEAM_B);
        Command command = command(List.of(TEAM_A.id(), TEAM_B.id()), false, 2, false, List.of(POOL_A));
        stubParentAndTeams(teams);
        Phase phase = stubPhaseCreation(POOL_A, 1, "pool-a");
        Game plannedGame = GameBuilder.newBuilder().phase(phase).court(POOL_A.court()).contestants(teams.stream().map(team -> new ContestantSlot(team, null)).toList()).build();
        Game savedGame = GameBuilder.from(plannedGame).id("game-a").build();
        when(poolGamePlanningService.plan(phase, teams, null, null, null, POOL_A.court(), false))
                .thenReturn(List.of(plannedGame));
        when(gameRepository.save(plannedGame)).thenReturn(savedGame);

        // WHEN
        List<Game> games = service.generate(command);

        // THEN
        assertThat(games).containsExactly(savedGame);
    }

    @ParameterizedTest(name = "{0}")
    @MethodSource("invalidCommands")
    void shouldRejectInvalidCommandsBeforeAccessingRepositories(String scenario, Command command, String message) {
        // GIVEN
        // The command supplied by the test case violates one rule.

        // WHEN
        Throwable error = catchThrowable(() -> service.generate(command));

        // THEN
        assertThat(error).isInstanceOf(IllegalArgumentException.class).hasMessageContaining(message);
        verifyNoInteractions(phaseRepository, teamRepository, poolGamePlanningService, gameRepository);
    }

    @ParameterizedTest(name = "{0}")
    @MethodSource("conflictingNames")
    void shouldRejectDuplicatePoolNamesBeforeCreatingPhases(String scenario, List<Pool> pools, List<Phase> siblings) {
        // GIVEN
        Command command = command(TEAM_IDS, false, 2, false, pools);
        when(phaseRepository.findByIdForUpdate(PARENT.id())).thenReturn(Optional.of(PARENT));
        when(phaseRepository.findByParentId(PARENT.id())).thenReturn(siblings);

        // WHEN
        Throwable error = catchThrowable(() -> service.generate(command));

        // THEN
        assertThat(error).isInstanceOf(IllegalArgumentException.class).hasMessage("Duplicate pool name: Poule A");
        verify(phaseRepository, never()).save(any());
        verifyNoInteractions(teamRepository, gameRepository);
    }

    @Test
    void shouldRejectAnUnknownParentBeforeCreatingPhases() {
        // GIVEN
        Command command = command(TEAM_IDS, false, 2, false, POOLS);
        when(phaseRepository.findByIdForUpdate(PARENT.id())).thenReturn(Optional.empty());

        // WHEN
        Throwable error = catchThrowable(() -> service.generate(command));

        // THEN
        assertThat(error).isInstanceOf(NoSuchElementException.class).hasMessage("Unknown phase parent");
        verify(phaseRepository, never()).save(any());
        verifyNoInteractions(teamRepository, gameRepository);
    }

    @Test
    void shouldRejectAnUnknownTeamBeforeCreatingPhases() {
        // GIVEN
        Command command = command(List.of(TEAM_A.id(), "missing"), false, 2, false, List.of(POOL_A));
        stubParentAndTeams(List.of(TEAM_A));
        when(teamRepository.findById("missing")).thenReturn(Optional.empty());

        // WHEN
        Throwable error = catchThrowable(() -> service.generate(command));

        // THEN
        assertThat(error).isInstanceOf(NoSuchElementException.class).hasMessage("Unknown team missing");
        verify(phaseRepository, never()).save(any());
        verifyNoInteractions(poolGamePlanningService, gameRepository);
    }

    private static Stream<Arguments> invalidCommands() {
        return Stream.of(
                Arguments.of("fewer than two teams per pool", command(TEAM_IDS, false, 1, false, POOLS),
                        "At least two teams"),
                Arguments.of("automatic referees with two teams", command(TEAM_IDS, false, 2, true, POOLS),
                        "At least three teams"),
                Arguments.of("teams left over", command(TEAM_IDS.subList(0, 3), false, 2, false, POOLS),
                        "number of pools"),
                Arguments.of("missing pool definition", command(TEAM_IDS, false, 2, false, List.of(POOL_A)),
                        "number of pools"),
                Arguments.of("duplicate team", command(List.of("a", "a", "c", "d"), false, 2, false, POOLS),
                        "non-blank and distinct"),
                Arguments.of("blank team ID", command(List.of(" ", "b", "c", "d"), false, 2, false, POOLS),
                        "non-blank and distinct"),
                Arguments.of("blank pool name", command(TEAM_IDS, false, 2, false, List.of(new Pool(" ", POOL_A.court()), POOL_B)),
                        "requires a name and a court"),
                Arguments.of("blank court", command(TEAM_IDS, false, 2, false, List.of(new Pool(POOL_A.name(), " "), POOL_B)),
                        "requires a name and a court"),
                Arguments.of("zero match duration", scheduledCommand(Duration.ZERO, BREAK), "must be positive"),
                Arguments.of("negative break duration", scheduledCommand(MATCH, BREAK.negated()), "must not be negative")
        );
    }

    private static Stream<Arguments> conflictingNames() {
        return Stream.of(
                Arguments.of("repeated in the request", List.of(POOL_A, new Pool(" Poule A ", POOL_B.court())), List.of()),
                Arguments.of("already used by a sibling", POOLS, List.of(poolPhase("existing", POOL_A.name(), 1)))
        );
    }

    private static Command command(List<String> teamIds, boolean randomize, int size, boolean referees, List<Pool> pools) {
        return new Command(PARENT.id(), null, null, null, teamIds, randomize, size, referees, pools);
    }

    private static Command scheduledCommand(Duration match, Duration pause) {
        return new Command(PARENT.id(), START, match, pause, TEAM_IDS, false, 2, false, POOLS);
    }

    private static Phase poolPhase(String id, String name, int order) {
        return new Phase(id, Optional.of(PARENT.id()), name, null, order, Optional.of(PhaseType.POOL));
    }

    private void stubParentAndTeams(List<Team> teams) {
        when(phaseRepository.findByIdForUpdate(PARENT.id())).thenReturn(Optional.of(PARENT));
        teams.forEach(team -> when(teamRepository.findById(team.id())).thenReturn(Optional.of(team)));
    }

    private Phase stubPhaseCreation(Pool pool, int order, String id) {
        Phase saved = poolPhase(id, pool.name(), order);
        when(phaseRepository.save(poolPhase(null, pool.name(), order))).thenReturn(saved);
        return saved;
    }
}

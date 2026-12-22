package com.gberard.tournament.domain.service;

import com.gberard.tournament.domain.model.Game;
import com.gberard.tournament.domain.model.Phase;
import com.gberard.tournament.domain.model.PhaseType;
import com.gberard.tournament.domain.port.input.GeneratePoolGamesUseCase.Command;
import com.gberard.tournament.domain.port.output.GameRepository;
import com.gberard.tournament.domain.port.output.PhaseRepository;
import com.gberard.tournament.domain.port.output.TeamRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;

import static com.gberard.tournament.TestUtils.PHASE_A;
import static com.gberard.tournament.TestUtils.TEAM_A;
import static com.gberard.tournament.TestUtils.TEAM_B;
import static com.gberard.tournament.TestUtils.TEAM_C;
import static com.gberard.tournament.TestUtils.gameBuilder;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class GeneratePoolGamesServiceTest {

    @InjectMocks
    private GeneratePoolGamesService service;

    @Mock
    private PhaseRepository phaseRepository;

    @Mock
    private GameRepository gameRepository;

    @Mock
    private TeamRepository teamRepository;

    @Mock
    private PoolGamePlanningService poolGamePlanningService;

    @Test
    void shouldCreateEveryPlannedGameForAPool() {
        // GIVEN
        var command = command(PHASE_A, true, TEAM_A.id(), TEAM_B.id(), TEAM_C.id());
        Game firstGame = gameBuilder()
                .id("game-1")
                .contestants(List.of(TEAM_A, TEAM_B))
                .refereeId(TEAM_C)
                .build();
        Game secondGame = gameBuilder()
                .id("game-2")
                .contestants(List.of(TEAM_A, TEAM_C))
                .refereeId(TEAM_B)
                .build();
        when(phaseRepository.findByIdForUpdate(PHASE_A.id())).thenReturn(Optional.of(PHASE_A));
        when(teamRepository.findById(TEAM_A.id())).thenReturn(Optional.of(TEAM_A));
        when(teamRepository.findById(TEAM_B.id())).thenReturn(Optional.of(TEAM_B));
        when(teamRepository.findById(TEAM_C.id())).thenReturn(Optional.of(TEAM_C));
        when(poolGamePlanningService.plan(
                eq(PHASE_A),
                eq(List.of(TEAM_A, TEAM_B, TEAM_C)),
                eq(LocalDateTime.parse("2026-06-20T09:00:00")),
                eq(Duration.ofMinutes(12)),
                eq(Duration.ofMinutes(3)),
                eq("Terrain 1"),
                eq(true)
        )).thenReturn(List.of(firstGame, secondGame));
        when(gameRepository.save(any(Game.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // WHEN
        var games = service.generate(command);

        // THEN
        assertThat(games).containsExactly(firstGame, secondGame);
        verify(gameRepository, times(2)).save(any(Game.class));
    }

    @Test
    void shouldRejectPoolGameGenerationForABracketPhase() {
        // GIVEN
        Phase bracket = new Phase("phase-bracket", "Finales", null, 2, PhaseType.BRACKET);
        var command = command(bracket, false, TEAM_A.id(), TEAM_B.id());
        when(phaseRepository.findByIdForUpdate(bracket.id())).thenReturn(Optional.of(bracket));

        // WHEN / THEN
        assertThatThrownBy(() -> service.generate(command))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Games can only be generated for a pool phase");
        verify(gameRepository, never()).save(any());
    }

    @Test
    void shouldRejectPoolGameGenerationForAnUntypedChildOfAPoolPhase() {
        Phase pool = new Phase("pool", "Poules principales", null, 1, PhaseType.POOL);
        Phase childPhase = new Phase(
                "pool-a",
                Optional.of(pool.id()),
                "Poule A",
                null,
                1,
                Optional.empty());
        var command = command(childPhase, false, TEAM_A.id(), TEAM_B.id());
        when(phaseRepository.findByIdForUpdate(childPhase.id())).thenReturn(Optional.of(childPhase));

        assertThatThrownBy(() -> service.generate(command))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Games can only be generated for a pool phase");
        verify(phaseRepository, never()).findByIdForUpdate(pool.id());
        verify(gameRepository, never()).save(any());
    }

    @Test
    void shouldRejectPoolGameGenerationWhenThePhaseAlreadyContainsGames() {
        // GIVEN
        var command = command(PHASE_A, false, TEAM_A.id(), TEAM_B.id());
        when(phaseRepository.findByIdForUpdate(PHASE_A.id())).thenReturn(Optional.of(PHASE_A));
        when(gameRepository.existsByPhaseId(PHASE_A.id())).thenReturn(true);

        // WHEN / THEN
        assertThatThrownBy(() -> service.generate(command))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("already contains games");
        verify(teamRepository, never()).findById(any());
        verify(gameRepository, never()).save(any());
    }

    @Test
    void shouldRejectTeamRefereesWhenThePoolHasOnlyTwoTeams() {
        // GIVEN
        var command = command(PHASE_A, true, TEAM_A.id(), TEAM_B.id());
        when(phaseRepository.findByIdForUpdate(PHASE_A.id())).thenReturn(Optional.of(PHASE_A));

        // WHEN / THEN
        assertThatThrownBy(() -> service.generate(command))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("At least three teams");
        verify(gameRepository, never()).save(any());
    }

    @Test
    void shouldCreateEveryPlannedGameWithoutTimeForAPool() {
        // GIVEN
        var command = new Command(PHASE_A.id(), null, null, null, "Terrain 1",
                new LinkedHashSet<>(List.of(TEAM_A.id(), TEAM_B.id())), false);
        Game plannedGame = gameBuilder()
                .id("game-1")
                .time(null)
                .contestants(List.of(TEAM_A, TEAM_B))
                .build();
        when(phaseRepository.findByIdForUpdate(PHASE_A.id())).thenReturn(Optional.of(PHASE_A));
        when(teamRepository.findById(TEAM_A.id())).thenReturn(Optional.of(TEAM_A));
        when(teamRepository.findById(TEAM_B.id())).thenReturn(Optional.of(TEAM_B));
        when(poolGamePlanningService.plan(
                eq(PHASE_A),
                eq(List.of(TEAM_A, TEAM_B)),
                eq(null),
                eq(null),
                eq(null),
                eq("Terrain 1"),
                eq(false)
        )).thenReturn(List.of(plannedGame));
        when(gameRepository.save(any(Game.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // WHEN
        var games = service.generate(command);

        // THEN
        assertThat(games).containsExactly(plannedGame);
    }

    @Test
    void shouldNotCreateAnyGameWhenATeamDoesNotExist() {
        // GIVEN
        var command = command(PHASE_A, false, TEAM_A.id(), "unknown");
        when(phaseRepository.findByIdForUpdate(PHASE_A.id())).thenReturn(Optional.of(PHASE_A));
        when(teamRepository.findById(TEAM_A.id())).thenReturn(Optional.of(TEAM_A));
        when(teamRepository.findById("unknown")).thenReturn(Optional.empty());

        // WHEN / THEN
        assertThatThrownBy(() -> service.generate(command))
                .isInstanceOf(NoSuchElementException.class)
                .hasMessage("Unknown team unknown");
        verify(poolGamePlanningService, never()).plan(
                any(), any(), any(), any(), any(), any(), anyBoolean()
        );
        verify(gameRepository, never()).save(any());
    }

    private Command command(Phase phase, boolean assignReferees, String... teamIds) {
        return new Command(
                phase.id(), LocalDateTime.parse("2026-06-20T09:00:00"),
                Duration.ofMinutes(12), Duration.ofMinutes(3), "Terrain 1",
                new LinkedHashSet<>(List.of(teamIds)), assignReferees
        );
    }
}

package com.gberard.tournament.application.api;

import static com.gberard.tournament.TestUtils.PHASE_A;
import static com.gberard.tournament.TestUtils.TEAM_A;
import static com.gberard.tournament.TestUtils.TEAM_B;
import static com.gberard.tournament.TestUtils.TEAM_C;
import static com.gberard.tournament.TestUtils.gameBuilder;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.gberard.tournament.domain.model.Game;
import com.gberard.tournament.domain.model.Phase;
import com.gberard.tournament.domain.model.PhaseType;
import com.gberard.tournament.domain.port.input.GameService;
import com.gberard.tournament.domain.port.input.GeneratePoolGamesUseCase;
import com.gberard.tournament.domain.port.input.PhaseService;
import com.gberard.tournament.domain.port.input.TeamService;
import com.gberard.tournament.generated.model.BulkGameChanges;
import com.gberard.tournament.generated.model.BulkUpdateGamesRequest;
import com.gberard.tournament.generated.model.CreateGameRequest;
import com.gberard.tournament.generated.model.GameContestantChoice;
import com.gberard.tournament.generated.model.GeneratePoolGamesRequest;

import jakarta.persistence.EntityNotFoundException;

@ExtendWith(MockitoExtension.class)
class GamesApiDelegateImplTest {

    @InjectMocks
    private GamesApiDelegateImpl gamesApiDelegate;

    @Mock
    private GameService gameService;

    @Mock
    private TeamService teamService;

    @Mock
    private PhaseService phaseService;

    @Mock
    private GeneratePoolGamesUseCase generatePoolGamesUseCase;

    @Test
    void shouldMapThePoolRequestToACommandAndReturnTheCreatedGames() {
        // GIVEN
        var teamIds = new LinkedHashSet<>(List.of(TEAM_A.id(), TEAM_B.id(), TEAM_C.id()));
        var request = new GeneratePoolGamesRequest(PHASE_A.id(), "Poule A", "Terrain 1", teamIds, true)
                .startTime(OffsetDateTime.parse("2026-06-20T11:00:00+02:00"))
                .gameDurationMinutes(12)
                .breakDurationMinutes(3);
        var command = new GeneratePoolGamesUseCase.Command(
                PHASE_A.id(), "Poule A", LocalDateTime.parse("2026-06-20T09:00:00"),
                Duration.ofMinutes(12), Duration.ofMinutes(3), "Terrain 1", teamIds, true
        );
        when(generatePoolGamesUseCase.generate(command)).thenReturn(List.of(gameBuilder().id("game-1").build()));

        // WHEN
        var response = gamesApiDelegate.generatePoolGames(request);

        // THEN
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(response.getBody()).extracting(com.gberard.tournament.generated.model.Game::getId)
                .containsExactly("game-1");
    }

    @Test
    void shouldReturnNotFoundWhenAPoolCommandReferencesAnUnknownTeam() {
        // GIVEN
        var request = new GeneratePoolGamesRequest(PHASE_A.id(), "Poule A", "Terrain 1", Set.of(TEAM_A.id(), "unknown"), false);
        when(generatePoolGamesUseCase.generate(any())).thenThrow(new NoSuchElementException("Unknown team unknown"));

        // WHEN / THEN
        assertThatThrownBy(() -> gamesApiDelegate.generatePoolGames(request))
                .isInstanceOfSatisfying(ResponseStatusException.class, exception -> {
                    assertThat(exception.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
                    assertThat(exception.getReason()).isEqualTo("Unknown team unknown");
                });
    }

    @Test
    void shouldApplyBulkChangesToEverySelectedGame() {
        // GIVEN
        Game firstGame = gameBuilder().id("game-1").court("Court 1").build();
        Game secondGame = gameBuilder().id("game-2").court("Court 2").build();
        OffsetDateTime newTime = OffsetDateTime.parse("2026-06-20T14:30:00Z");
        var request = new BulkUpdateGamesRequest(
                Set.of(firstGame.id(), secondGame.id()),
                new BulkGameChanges().court("Central").time(newTime)
        );
        when(gameService.findById(firstGame.id())).thenReturn(Optional.of(firstGame));
        when(gameService.findById(secondGame.id())).thenReturn(Optional.of(secondGame));
        when(gameService.update(any(Game.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // WHEN
        var response = gamesApiDelegate.bulkUpdateGames(request);

        // THEN
        var gameCaptor = ArgumentCaptor.forClass(Game.class);
        verify(gameService, org.mockito.Mockito.times(2)).update(gameCaptor.capture());
        assertThat(gameCaptor.getAllValues())
                .allSatisfy(game -> {
                    assertThat(game.court()).isEqualTo("Central");
                    assertThat(game.time()).isEqualTo(newTime.toLocalDateTime());
                });
        assertThat(response.getBody()).hasSize(2);
    }

    @Test
    void shouldClearTimeWhenBulkUpdatingSelectedGames() {
        // GIVEN
        Game game = gameBuilder()
                .id("game-1")
                .time(LocalDateTime.parse("2026-06-20T14:30:00"))
                .build();
        var request = new BulkUpdateGamesRequest(
                Set.of(game.id()),
                new BulkGameChanges().clearTime(true)
        );
        when(gameService.findById(game.id())).thenReturn(Optional.of(game));
        when(gameService.update(any(Game.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // WHEN
        gamesApiDelegate.bulkUpdateGames(request);

        // THEN
        var gameCaptor = ArgumentCaptor.forClass(Game.class);
        verify(gameService).update(gameCaptor.capture());
        assertThat(gameCaptor.getValue().time()).isNull();
    }

    @Test
    void shouldShiftEverySelectedGameByTheRequestedNumberOfMinutes() {
        // GIVEN
        Game firstGame = gameBuilder()
                .id("game-1")
                .time(LocalDateTime.parse("2026-06-20T14:30:00"))
                .build();
        Game secondGame = gameBuilder()
                .id("game-2")
                .time(LocalDateTime.parse("2026-06-20T16:00:00"))
                .build();
        var request = new BulkUpdateGamesRequest(
                Set.of(firstGame.id(), secondGame.id()),
                new BulkGameChanges().timeOffsetMinutes(-15)
        );
        when(gameService.findById(firstGame.id())).thenReturn(Optional.of(firstGame));
        when(gameService.findById(secondGame.id())).thenReturn(Optional.of(secondGame));
        when(gameService.update(any(Game.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // WHEN
        gamesApiDelegate.bulkUpdateGames(request);

        // THEN
        var gameCaptor = ArgumentCaptor.forClass(Game.class);
        verify(gameService, org.mockito.Mockito.times(2)).update(gameCaptor.capture());
        assertThat(gameCaptor.getAllValues())
                .extracting(Game::time)
                .containsExactlyInAnyOrder(
                        LocalDateTime.parse("2026-06-20T14:15:00"),
                        LocalDateTime.parse("2026-06-20T15:45:00")
                );
    }

    @Test
    void shouldRejectAnAbsoluteTimeCombinedWithATimeOffset() {
        // GIVEN
        var request = new BulkUpdateGamesRequest(
                Set.of("game-1"),
                new BulkGameChanges()
                        .time(OffsetDateTime.parse("2026-06-20T14:30:00Z"))
                        .timeOffsetMinutes(15)
        );

        // WHEN / THEN
        assertThatThrownBy(() -> gamesApiDelegate.bulkUpdateGames(request))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("time and timeOffsetMinutes cannot be used together");
        verify(gameService, never()).findById(any());
    }

    @Test
    void shouldResolveReferencesBeforeApplyingBulkChanges() {
        // GIVEN
        Game game = gameBuilder().id("game-1").build();
        var request = new BulkUpdateGamesRequest(
                Set.of(game.id()),
                new BulkGameChanges()
                        .phaseId(PHASE_A.id())
                        .refereeId(TEAM_A.id())
        );
        when(gameService.findById(game.id())).thenReturn(Optional.of(game));
        when(phaseService.findById(PHASE_A.id())).thenReturn(Optional.of(PHASE_A));
        when(teamService.findById(TEAM_A.id())).thenReturn(Optional.of(TEAM_A));
        when(gameService.update(any(Game.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // WHEN
        gamesApiDelegate.bulkUpdateGames(request);

        // THEN
        verify(phaseService).findById(PHASE_A.id());
        verify(teamService).findById(TEAM_A.id());
    }

    @Test
    void shouldCreateGameWithoutTime() {
        // GIVEN
        var request = new CreateGameRequest()
                .phaseId(PHASE_A.id())
                .time(null)
                .court("Terrain 1")
                .contestants(List.of(new GameContestantChoice().teamId(TEAM_A.id()),
                        new GameContestantChoice().teamId(TEAM_B.id())));
        var command = new GameService.Command(PHASE_A.id(), null, "Terrain 1", List.of(
                new GameService.ContestantChoice(TEAM_A.id(), null),
                new GameService.ContestantChoice(TEAM_B.id(), null)), null);
        when(gameService.create(command)).thenReturn(gameBuilder().time(null).build());

        // WHEN
        var response = gamesApiDelegate.createGame(request);

        // THEN
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(response.getBody().getTime()).isNull();
    }

    @Test
    void shouldExposeTheCompletePhasePathFromRootToCurrentPhase() {
        Phase root = new Phase("root", "Tournoi", null, 1, PhaseType.POOL);
        Phase child = new Phase(
                "child",
                Optional.of(root.id()),
                "Finale",
                null,
                1,
                Optional.empty());
        Game game = gameBuilder().phasePath(List.of(root, child)).build();
        when(gameService.findById(game.id())).thenReturn(Optional.of(game));

        var response = gamesApiDelegate.getGameById(game.id());

        assertThat(response.getBody().getPhasePath())
                .extracting(com.gberard.tournament.generated.model.Phase::getId)
                .containsExactly(root.id(), child.id());
    }

    @Test
    void shouldNotUpdateAnyGameWhenASelectedGameDoesNotExist() {
        // GIVEN
        Game game = gameBuilder().id("game-1").build();
        var request = new BulkUpdateGamesRequest(
                new LinkedHashSet<>(List.of(game.id(), "unknown")),
                new BulkGameChanges().court("Central")
        );
        when(gameService.findById(game.id())).thenReturn(Optional.of(game));
        when(gameService.findById("unknown")).thenReturn(Optional.empty());

        // WHEN / THEN
        assertThatThrownBy(() -> gamesApiDelegate.bulkUpdateGames(request))
                .isInstanceOf(EntityNotFoundException.class);
        verify(gameService, never()).update(any());
    }

    @Test
    void shouldRejectBulkUpdateWithoutChanges() {
        // GIVEN
        var request = new BulkUpdateGamesRequest(Set.of("game-1"), new BulkGameChanges());

        // WHEN / THEN
        assertThatThrownBy(() -> gamesApiDelegate.bulkUpdateGames(request))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("At least one change is required");
        verify(gameService, never()).findById(any());
        verify(gameService, never()).update(any());
    }
}

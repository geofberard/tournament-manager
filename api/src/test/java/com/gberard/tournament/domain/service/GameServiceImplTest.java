package com.gberard.tournament.domain.service;

import java.util.List;
import java.util.Optional;

import static com.gberard.tournament.TestUtils.*;
import static org.mockito.Mockito.verify;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import com.gberard.tournament.domain.model.ContestantSlot;
import com.gberard.tournament.domain.model.Game;
import com.gberard.tournament.domain.model.GameOutcomeRule;
import com.gberard.tournament.domain.port.input.GameService.Command;
import com.gberard.tournament.domain.port.input.GameService.ContestantChoice;
import com.gberard.tournament.domain.port.output.GameRepository;
import com.gberard.tournament.domain.port.output.PhaseRepository;
import com.gberard.tournament.domain.port.output.TeamRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class GameServiceImplTest {

    private GameServiceImpl gameService;

    @Mock
    private GameRepository gameRepository;

    @Mock
    private PhaseRepository phaseRepository;

    @Mock
    private TeamRepository teamRepository;

    @BeforeEach
    void setUp() {
        gameService = new GameServiceImpl(gameRepository, phaseRepository, teamRepository,
                new GameDependencyUpdateService(gameRepository));
    }

    @Test
    void shouldDelegatePositionGenerationToRepositoryWhenCreatingGame() {
        // GIVEN
        var command = new Command(PHASE_A.id(), null, "Central", List.of(
                new ContestantChoice(TEAM_A.id(), null), new ContestantChoice(TEAM_A.id(), null)), null);
        when(phaseRepository.findById(PHASE_A.id())).thenReturn(Optional.of(PHASE_A));
        when(teamRepository.findById(TEAM_A.id())).thenReturn(Optional.of(TEAM_A));
        Game savedGame = gameBuilder().position(1L).build();
        when(gameRepository.save(any(Game.class))).thenReturn(savedGame);

        // WHEN
        Game createdGame = gameService.create(command);

        // THEN
        ArgumentCaptor<Game> gameCaptor = ArgumentCaptor.forClass(Game.class);
        verify(gameRepository).save(gameCaptor.capture());
        assertThat(gameCaptor.getValue().position()).isNull();
        assertThat(createdGame.position()).isEqualTo(1L);
    }

    @Test
    void shouldClearTheScoreWhenAContestantBecomesPending() {
        // GIVEN
        Game game = buildGame(TEAM_A, 21, TEAM_B, 18);
        var rule = new GameOutcomeRule("semi", GameOutcomeRule.Outcome.WINNER);
        var command = new Command(PHASE_A.id(), null, "Central", List.of(
                new ContestantChoice(null, rule), new ContestantChoice(TEAM_B.id(), null)), null);
        when(gameRepository.findById(game.id())).thenReturn(Optional.of(game));
        when(gameRepository.findById("semi")).thenReturn(Optional.of(gameBuilder().id("semi").build()));
        when(phaseRepository.findById(PHASE_A.id())).thenReturn(Optional.of(PHASE_A));
        when(teamRepository.findById(TEAM_B.id())).thenReturn(Optional.of(TEAM_B));
        when(gameRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        // WHEN
        Game updated = gameService.update(game.id(), command);

        // THEN
        assertThat(updated.score()).isEmpty();
        assertThat(updated.contestants().getFirst().rule()).isEqualTo(rule);
    }

    @Test
    void shouldKeepTheQualifiedTeamAndScoreWhenEditingTheCourt() {
        var rule = new GameOutcomeRule("semi", GameOutcomeRule.Outcome.WINNER);
        var game = gameBuilder().contestants(List.of(new ContestantSlot(TEAM_A, rule), new ContestantSlot(TEAM_B, null)))
                .score(buildSimpleScore(TEAM_A, 21, TEAM_B, 18)).build();
        var command = new Command(PHASE_A.id(), null, "Central", List.of(
                new ContestantChoice(null, rule), new ContestantChoice(TEAM_B.id(), null)), null);
        when(gameRepository.findById(game.id())).thenReturn(Optional.of(game));
        when(gameRepository.findById("semi")).thenReturn(Optional.of(
                gameBuilder().id("semi").score(buildSimpleScore(TEAM_A, 21, TEAM_B, 18)).build()));
        when(phaseRepository.findById(PHASE_A.id())).thenReturn(Optional.of(PHASE_A));
        when(teamRepository.findById(TEAM_B.id())).thenReturn(Optional.of(TEAM_B));
        when(gameRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        Game updated = gameService.update(game.id(), command);

        assertThat(updated.court()).isEqualTo("Central");
        assertThat(updated.contestants()).isEqualTo(game.contestants());
        assertThat(updated.score()).isEqualTo(game.score());
    }

    @Test
    void shouldSaveTheResultAndCompleteTheGame() {
        // GIVEN
        Game game = gameBuilder().build();
        var score = buildSimpleScore(TEAM_A, 21, TEAM_B, 18);
        when(gameRepository.findById(game.id())).thenReturn(Optional.of(game));
        when(gameRepository.save(game.withScore(score))).thenReturn(game.withScore(score));

        // WHEN / THEN
        assertThat(gameService.updateScore(game.id(), score)).isEqualTo(score);
    }

    @Test
    void shouldScheduleTheGameAgainWhenDeletingItsScore() {
        // GIVEN
        Game game = buildGame(TEAM_A, 21, TEAM_B, 18);
        when(gameRepository.findById(game.id())).thenReturn(Optional.of(game));
        when(gameRepository.save(game.withoutScore())).thenReturn(game.withoutScore());

        // WHEN
        gameService.deleteScore(game.id());

        // THEN
        verify(gameRepository).save(game.withoutScore());
    }
}

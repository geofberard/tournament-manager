package com.gberard.tournament.domain.service;

import com.gberard.tournament.domain.model.ContestantSlot;
import com.gberard.tournament.domain.model.GameOutcomeRule;
import com.gberard.tournament.domain.port.output.GameRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static com.gberard.tournament.TestUtils.*;
import static com.gberard.tournament.domain.model.GameOutcomeRule.Outcome.LOSER;
import static com.gberard.tournament.domain.model.GameOutcomeRule.Outcome.WINNER;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class GameDependencyUpdateServiceTest {

    @Mock
    private GameRepository gameRepository;

    @InjectMocks
    private GameDependencyUpdateService service;

    @Test
    void shouldResolveWinnerAndLoserFromSourceScore() {
        // GIVEN
        var source = gameBuilder().id("source").score(buildSimpleScore(TEAM_A, 21, TEAM_B, 18)).build();
        var game = gameBuilder().contestants(List.of(
                new ContestantSlot(null, new GameOutcomeRule("source", WINNER)),
                new ContestantSlot(null, new GameOutcomeRule("source", LOSER)))).build();
        when(gameRepository.findById(source.id())).thenReturn(Optional.of(source));

        // WHEN
        var updated = service.updateFromSources(game);

        // THEN
        assertThat(updated.teams()).containsExactly(TEAM_A, TEAM_B);
    }

    @Test
    void shouldClearScoreWhenQualifiedTeamChanges() {
        // GIVEN
        var source = gameBuilder().id("source").score(buildSimpleScore(TEAM_A, 18, TEAM_B, 21)).build();
        var game = gameBuilder().contestants(List.of(
                new ContestantSlot(TEAM_A, new GameOutcomeRule("source", WINNER)),
                new ContestantSlot(TEAM_C, null)))
                .score(buildSimpleScore(TEAM_A, 21, TEAM_C, 18)).build();
        when(gameRepository.findById(source.id())).thenReturn(Optional.of(source));

        // WHEN
        var updated = service.updateFromSources(game);

        // THEN
        assertThat(updated.teams()).containsExactly(TEAM_B, TEAM_C);
        assertThat(updated.score()).isEmpty();
    }

    @Test
    void shouldLeaveQualificationPendingWhenSourceIsDrawn() {
        // GIVEN
        var source = gameBuilder().id("source").score(buildSimpleScore(TEAM_A, 10, TEAM_B, 10)).build();
        var game = gameBuilder().contestants(List.of(
                new ContestantSlot(TEAM_A, new GameOutcomeRule("source", WINNER)),
                new ContestantSlot(TEAM_C, null))).build();
        when(gameRepository.findById(source.id())).thenReturn(Optional.of(source));

        // WHEN
        var updated = service.updateFromSources(game);

        // THEN
        assertThat(updated.contestants().getFirst().team()).isNull();
    }
}

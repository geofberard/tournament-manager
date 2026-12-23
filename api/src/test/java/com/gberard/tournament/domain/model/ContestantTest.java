package com.gberard.tournament.domain.model;

import com.gberard.tournament.domain.exception.GameWriteException;
import org.junit.jupiter.api.Test;

import java.util.List;

import static com.gberard.tournament.TestUtils.*;
import static com.gberard.tournament.domain.model.GameOutcomeRule.Outcome.WINNER;
import static org.assertj.core.api.Assertions.*;

class ContestantTest {
    @Test
    void shouldRequireATeamOrARule() {
        assertThatThrownBy(() -> new Contestant(null, null)).isInstanceOf(GameWriteException.class);
    }

    @Test
    void shouldAllowScoringOnlyOnceBothTeamsAreKnown() {
        // GIVEN
        var rule = new GameOutcomeRule("semi", WINNER);
        var opponent = new Contestant(TEAM_B, null);
        var game = gameBuilder().contestants(List.of(new Contestant(null, rule), opponent)).build();
        var score = buildSimpleScore(TEAM_A, 21, TEAM_B, 18);

        // WHEN / THEN
        assertThat(game.teams()).containsExactly(TEAM_B);
        assertThatThrownBy(() -> game.withScore(score)).isInstanceOf(GameWriteException.class);
        var resolved = GameBuilder.from(game).contestants(List.of(new Contestant(TEAM_A, rule), opponent)).build();
        assertThat(resolved.withScore(score).contestants().getFirst().rule()).isEqualTo(rule);
    }
}

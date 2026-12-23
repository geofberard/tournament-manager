package com.gberard.tournament.application.api;

import com.gberard.tournament.domain.port.input.GameService;
import com.gberard.tournament.generated.model.UpsertGameScoreRequest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import static com.gberard.tournament.TestUtils.*;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ScoresApiDelegateImplTest {

    @InjectMocks
    private ScoresApiDelegateImpl scoresApiDelegate;

    @Mock
    private GameService gameService;

    @Test
    void shouldDeleteAnExistingGameScore() {
        var response = scoresApiDelegate.deleteGameScore("game_1");

        verify(gameService).deleteScore("game_1");
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
    }

    @Test
    void shouldReturnTheSavedGameScore() {
        // GIVEN
        var score = buildSimpleScore(TEAM_A, 15, TEAM_B, 11);
        when(gameService.updateScore("game_1", score)).thenReturn(score);

        // WHEN
        var response = scoresApiDelegate.upsertGameScore("game_1", new UpsertGameScoreRequest().pointsByTeam(score.result()));

        // THEN
        assertThat(response.getBody().getPointsByTeam()).isEqualTo(score.result());
    }
}

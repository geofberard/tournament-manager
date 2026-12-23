package com.gberard.tournament.application.api;

import com.gberard.tournament.domain.model.score.SimpleScore;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;

import com.gberard.tournament.application.mapper.GameScoreMapper;
import com.gberard.tournament.domain.port.input.GameService;
import com.gberard.tournament.generated.api.ScoresApiDelegate;
import com.gberard.tournament.generated.model.GameScore;
import com.gberard.tournament.generated.model.UpsertGameScoreRequest;

@Service
public class ScoresApiDelegateImpl implements ScoresApiDelegate {

    @Autowired
    public GameService gameService;

    @Override
    public ResponseEntity<Void> deleteGameScore(String gameId) {
        gameService.deleteScore(gameId);

        return ResponseEntity.noContent().build();
    }

    @Override
    public ResponseEntity<GameScore> getGameScore(String gameId) {
        throw new UnsupportedOperationException("Not implemented yet");
    }

    @Override
    public ResponseEntity<GameScore> upsertGameScore(String gameId, UpsertGameScoreRequest upsertGameScoreRequest) {
        var score = gameService.updateScore(gameId, new SimpleScore(upsertGameScoreRequest.getPointsByTeam()));
        return ResponseEntity.ok(GameScoreMapper.toApi(score));
    }
}

package com.gberard.tournament.application.mapper;

import com.gberard.tournament.domain.model.score.SimpleScore;
import com.gberard.tournament.generated.model.GameScore;

public final class GameScoreMapper {

    public static GameScore toApi(SimpleScore score) {
        return new GameScore().pointsByTeam(score.result());
    }
}

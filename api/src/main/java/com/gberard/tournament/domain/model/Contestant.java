package com.gberard.tournament.domain.model;

import com.gberard.tournament.domain.exception.GameWriteException;

import static com.gberard.tournament.domain.exception.GameWriteException.Reason.INVALID_CONTESTANTS;

public record Contestant(Team team, GameOutcomeRule rule) {
    public Contestant {
        if (team == null && rule == null) {
            throw new GameWriteException(INVALID_CONTESTANTS, "Provide a team or an outcome rule");
        }
    }
}

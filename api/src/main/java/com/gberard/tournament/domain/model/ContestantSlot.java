package com.gberard.tournament.domain.model;

import com.gberard.tournament.domain.exception.GameWriteException;

import static com.gberard.tournament.domain.exception.GameWriteException.Reason.INVALID_CONTESTANTS;

public record ContestantSlot(Team team, GameOutcomeRule rule) {
    public ContestantSlot {
        if (team == null && rule == null) {
            throw new GameWriteException(INVALID_CONTESTANTS, "Provide a team or an outcome rule");
        }
    }
}

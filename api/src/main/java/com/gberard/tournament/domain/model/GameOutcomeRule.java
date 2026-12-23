package com.gberard.tournament.domain.model;

import java.util.Objects;

public record GameOutcomeRule(String sourceGameId, Outcome outcome) {
    public GameOutcomeRule {
        Objects.requireNonNull(sourceGameId);
        Objects.requireNonNull(outcome);
    }

    public enum Outcome {
        WINNER, LOSER
    }
}

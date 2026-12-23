package com.gberard.tournament.domain.exception;

public class GameWriteException extends RuntimeException {
    private final Reason reason;

    public GameWriteException(Reason reason, String message) {
        super(message);
        this.reason = reason;
    }

    public Reason reason() {
        return reason;
    }

    public enum Reason {
        INVALID_CONTESTANTS,
        TEAM_NOT_FOUND,
        PHASE_NOT_FOUND,
        GAME_NOT_FOUND,
        SOURCE_GAME_NOT_FOUND,
        GAME_DEPENDENCY_CYCLE,
        GAME_IN_USE,
        GAME_CONTESTANTS_PENDING,
        INVALID_GAME_SCORE
    }
}

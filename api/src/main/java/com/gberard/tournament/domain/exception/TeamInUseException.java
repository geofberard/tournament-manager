package com.gberard.tournament.domain.exception;

public class TeamInUseException extends RuntimeException {

    private final String teamId;

    public TeamInUseException(String teamId) {
        this(teamId, "Team " + teamId + " is still referenced by existing games");
    }

    public TeamInUseException(String teamId, String message) {
        super(message);
        this.teamId = teamId;
    }

    public String teamId() {
        return teamId;
    }
}

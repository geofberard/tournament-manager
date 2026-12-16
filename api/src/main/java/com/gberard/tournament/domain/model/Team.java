package com.gberard.tournament.domain.model;

public record Team(String id, String name, boolean checkedIn) implements Identified {
    public Team(String id, String name) {
        this(id, name, false);
    }
}

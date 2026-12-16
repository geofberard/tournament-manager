package com.gberard.tournament.infrastructure.repository.jpa.model;

import com.gberard.tournament.domain.model.Team;
import jakarta.persistence.*;

import java.util.UUID;

@Entity(name = "team")
@Table(name = "teams")
public class TeamEntity {

    @Id
    String id;

    String name;

    @Column(name = "checked_in", nullable = false)
    boolean checkedIn;

    @PrePersist
    public void generateUUID() {
        if (this.id == null) {
            this.id = "team_" + UUID.randomUUID();
        }
    }

    public static Team toDomain(TeamEntity teamEntity) {
        return new Team(teamEntity.id, teamEntity.name, teamEntity.checkedIn);
    }

    public static TeamEntity toEntity(Team team) {
        TeamEntity entity = new TeamEntity();
        entity.id = team.id();
        entity.name = team.name();
        entity.checkedIn = team.checkedIn();
        return entity;
    }

}

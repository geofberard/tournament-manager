package com.gberard.tournament.infrastructure.repository.jpa.model;

import com.gberard.tournament.domain.model.Contestant;
import com.gberard.tournament.domain.model.GameOutcomeRule;
import jakarta.persistence.*;

@Embeddable
class GameContestantSlot {
    @ManyToOne
    @JoinColumn(name = "team_id")
    private TeamEntity team;

    @Column(name = "source_game_id")
    private String sourceGameId;

    @Enumerated(EnumType.STRING)
    @Column(length = 6)
    private GameOutcomeRule.Outcome outcome;

    protected GameContestantSlot() {
    }

    GameContestantSlot(Contestant contestant) {
        team = contestant.team() == null ? null : TeamEntity.toEntity(contestant.team());
        if (contestant.rule() != null) {
            sourceGameId = contestant.rule().sourceGameId();
            outcome = contestant.rule().outcome();
        }
    }

    Contestant toDomain() {
        return new Contestant(team == null ? null : TeamEntity.toDomain(team),
                sourceGameId == null ? null : new GameOutcomeRule(sourceGameId, outcome));
    }
}

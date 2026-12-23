package com.gberard.tournament.infrastructure.repository.jpa.model;

import com.gberard.tournament.domain.model.ContestantSlot;
import com.gberard.tournament.domain.model.Game;
import com.gberard.tournament.domain.model.GameStatus;
import com.gberard.tournament.domain.model.score.SimpleScore;
import com.gberard.tournament.infrastructure.serializer.score.DepthOneScoreRaw;
import jakarta.persistence.*;
import org.hibernate.annotations.Generated;
import org.hibernate.generator.EventType;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Entity(name = "game")
@Table(name = "games")
public class GameEntity {

    @Id
    String id;

    @Column(name = "time")
    private LocalDateTime time;

    @Generated(event = EventType.INSERT)
    @Column(name = "position", nullable = false, insertable = false, updatable = false)
    private Long position;

    @Column(name = "phase_id", nullable = false)
    private String phaseId;

    @ManyToOne(optional = false)
    @JoinColumn(name = "phase_id", referencedColumnName = "id", nullable = false, insertable = false, updatable = false)
    private PhaseEntity phase;

    private String court;
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private GameStatus status;
    private String scoreData;

    @ElementCollection
    @CollectionTable(name = "game_contestant_slots", joinColumns = @JoinColumn(name = "game_id"))
    @OrderColumn(name = "slot")
    private List<GameContestantSlot> slots;

    @ManyToOne
    @JoinColumn(name = "referee_id", referencedColumnName = "id", nullable = true)
    private TeamEntity referee;


    @PrePersist
    public void generateUUID() {
        if (this.id == null) {
            this.id = "game_" + UUID.randomUUID();
        }
    }

    public static Game toDomain(GameEntity entity) {
        List<ContestantSlot> contestants = entity.slots.stream().map(GameContestantSlot::toDomain).toList();
        Optional<SimpleScore> score = Optional.ofNullable(entity.scoreData)
                .map(data -> DepthOneScoreRaw.deserialize(data, contestants.stream().map(ContestantSlot::team).toList()));
        return new Game(
                entity.id,
                PhaseEntity.toDomainPath(entity.phase),
                entity.time,
                entity.court,
                entity.position,
                contestants,
                Optional.ofNullable(entity.referee).map(TeamEntity::toDomain),
                entity.status,
                score);
    }

    public static GameEntity toEntity(Game game) {
        return toEntity(game, PhaseEntity.toEntity(game.phase()));
    }

    public static GameEntity toEntity(Game game, PhaseEntity phase) {
        GameEntity entity = new GameEntity();
        entity.id = game.id();
        entity.phaseId = game.phase().id();
        entity.phase = phase;
        entity.time = game.time();
        entity.court = game.court();
        entity.position = game.position();
        entity.slots = game.contestants().stream().map(GameContestantSlot::new).toList();
        entity.referee = game.refereeId().map(TeamEntity::toEntity).orElse(null);
        entity.status = game.status();
        game.score().ifPresent(score -> entity.scoreData = DepthOneScoreRaw.serialize(score, game.teams()));
        return entity;
    }

}

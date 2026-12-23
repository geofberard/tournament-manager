package com.gberard.tournament.domain.model;

import com.gberard.tournament.domain.exception.GameWriteException;
import com.gberard.tournament.domain.model.score.SimpleScore;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

public final class Game implements Identified {
    private final String id;
    private final List<Phase> phasePath;
    private final LocalDateTime time;
    private final String court;
    private final Long position;
    private final List<ContestantSlot> contestants;
    private final Optional<Team> refereeId;
    private final GameStatus status;
    private final Optional<SimpleScore> score;

    public Game(
            String id,
            Phase phase,
            LocalDateTime time,
            String court,
            Long position,
            List<ContestantSlot> contestants,
            Optional<Team> refereeId,
            GameStatus status,
            Optional<SimpleScore> score
    ) {
        this(id, List.of(phase), time, court, position, contestants, refereeId, status, score);
    }

    public Game(
            String id,
            List<Phase> phasePath,
            LocalDateTime time,
            String court,
            Long position,
            List<ContestantSlot> contestants,
            Optional<Team> refereeId,
            GameStatus status,
            Optional<SimpleScore> score
    ) {
        this.id = id;
        this.phasePath = List.copyOf(Objects.requireNonNull(phasePath, "phasePath must not be null"));
        if (this.phasePath.isEmpty()) {
            throw new IllegalArgumentException("phasePath must not be empty");
        }
        this.time = time;
        this.court = Objects.requireNonNull(court, "court must not be null");
        this.position = position;
        this.contestants = List.copyOf(Objects.requireNonNull(contestants, "contestants must not be null"));
        this.refereeId = Objects.requireNonNull(refereeId, "refereeId must not be null");
        this.status = Objects.requireNonNull(status, "status must not be null");
        this.score = Objects.requireNonNull(score, "score must not be null");
        if (hasPendingContestants() && (score.isPresent() || status == GameStatus.COMPLETED)) {
            throw new GameWriteException(GameWriteException.Reason.GAME_CONTESTANTS_PENDING,
                    "The teams must be known before entering a score");
        }
        score.ifPresent(this::validateScore);
    }

    private void validateScore(SimpleScore score) {
        var points = score.result();
        if (points == null || !points.keySet().equals(teamIds(contestants))
                || points.values().stream().anyMatch(value -> value == null || value < 0)) {
            throw new GameWriteException(GameWriteException.Reason.INVALID_GAME_SCORE,
                    "Provide one non-negative score per team");
        }
    }

    @Override
    public String id() {
        return id;
    }

    public LocalDateTime time() {
        return time;
    }

    public Phase phase() {
        return phasePath.getLast();
    }

    public List<Phase> phasePath() {
        return phasePath;
    }

    public String court() {
        return court;
    }

    public Long position() {
        return position;
    }

    public List<ContestantSlot> contestants() {
        return contestants;
    }

    public List<Team> teams() {
        return contestants.stream().map(ContestantSlot::team).filter(Objects::nonNull).toList();
    }

    public boolean hasSameTeams(List<ContestantSlot> other) {
        return teamIds(contestants).equals(teamIds(other));
    }

    private static Set<String> teamIds(List<ContestantSlot> contestants) {
        return contestants.stream().map(ContestantSlot::team).filter(Objects::nonNull).map(Team::id).collect(Collectors.toSet());
    }

    public boolean hasPendingContestants() {
        return contestants.stream().anyMatch(contestant -> contestant.team() == null);
    }

    public Optional<Team> refereeId() {
        return refereeId;
    }

    public GameStatus status() {
        return status;
    }

    public Optional<SimpleScore> score() {
        return score;
    }

    public Game withScore(SimpleScore newScore) {
        return new Game(id, phasePath, time, court, position, contestants, refereeId, GameStatus.COMPLETED, Optional.of(newScore));
    }

    public Game withoutScore() {
        return new Game(id, phasePath, time, court, position, contestants, refereeId, GameStatus.SCHEDULED, Optional.empty());
    }

    @Override
    public boolean equals(Object other) {
        if (this == other) {
            return true;
        }
        if (!(other instanceof Game game)) {
            return false;
        }
        return Objects.equals(id, game.id)
                && Objects.equals(phasePath, game.phasePath)
                && Objects.equals(time, game.time)
                && Objects.equals(court, game.court)
                && Objects.equals(position, game.position)
                && Objects.equals(contestants, game.contestants)
                && Objects.equals(refereeId, game.refereeId)
                && status == game.status
                && Objects.equals(score, game.score);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id, phasePath, time, court, position, contestants, refereeId, status, score);
    }

    @Override
    public String toString() {
        return "Game[" +
                "id=" + id +
                ", phasePath=" + phasePath +
                ", time=" + time +
                ", court=" + court +
                ", position=" + position +
                ", contestants=" + contestants +
                ", refereeId=" + refereeId +
                ", status=" + status +
                ", score=" + score +
                ']';
    }
}

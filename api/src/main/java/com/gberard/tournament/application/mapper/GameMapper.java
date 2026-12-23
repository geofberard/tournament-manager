package com.gberard.tournament.application.mapper;

import static java.util.stream.Collectors.*;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.Set;

import com.gberard.tournament.domain.model.GameBuilder;
import com.gberard.tournament.generated.model.BulkGameChanges;
import com.gberard.tournament.domain.port.input.GameService;

public final class GameMapper {

    public static com.gberard.tournament.generated.model.Game toApi(com.gberard.tournament.domain.model.Game game) {
        return new com.gberard.tournament.generated.model.Game()
                .id(game.id())
                .phase(PhaseMapper.toApi(game.phase()))
                .phasePath(game.phasePath().stream().map(PhaseMapper::toApi).toList())
                .court(game.court())
                .position(game.position())
                .contestants(game.teams().stream().map(TeamMapper::toApi).collect(toSet()))
                .referee(game.refereeId().map(TeamMapper::toApi).orElse(null))
                .time(game.time() == null ? null : game.time().atOffset(java.time.ZoneOffset.UTC))
                .status(com.gberard.tournament.generated.model.GameStatus.valueOf(game.status().name()))
                .score(game.score().map(GameScoreMapper::toApi).orElse(null));
    }

    public static GameService.Command toCommand(String phaseId, OffsetDateTime time, String court,
                                                Set<String> teamIds, String refereeId) {
        return new GameService.Command(phaseId, time == null ? null : time.toLocalDateTime(), court,
                teamIds.stream().map(id -> new GameService.ContestantChoice(id, null)).toList(), refereeId);
    }

    public static com.gberard.tournament.domain.model.Game applyChanges(
            com.gberard.tournament.domain.model.Game existingGame,
            BulkGameChanges changes,
            com.gberard.tournament.domain.model.Phase phase,
            Optional<com.gberard.tournament.domain.model.Team> referee
    ) {
        var updatedGame = GameBuilder.from(existingGame);

        if (phase != null) {
            updatedGame.phase(phase);
        }
        if (changes.getTime() != null) {
            updatedGame.time(changes.getTime().toLocalDateTime());
        } else if (Boolean.TRUE.equals(changes.getClearTime())) {
            updatedGame.time(null);
        } else if (changes.getTimeOffsetMinutes() != null) {
            updatedGame.time(existingGame.time().plusMinutes(changes.getTimeOffsetMinutes()));
        }
        if (changes.getCourt() != null) {
            updatedGame.court(changes.getCourt());
        }
        if (referee != null) {
            updatedGame.refereeId(referee);
        }

        return updatedGame.build();
    }

}

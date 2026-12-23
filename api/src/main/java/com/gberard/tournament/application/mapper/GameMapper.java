package com.gberard.tournament.application.mapper;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

import com.gberard.tournament.domain.model.ContestantSlot;
import com.gberard.tournament.domain.model.GameBuilder;
import com.gberard.tournament.domain.model.GameOutcomeRule;
import com.gberard.tournament.domain.port.input.GameService;
import com.gberard.tournament.generated.model.BulkGameChanges;
import com.gberard.tournament.generated.model.GameContestantChoice;
import com.gberard.tournament.generated.model.GameContestantSlot;
import com.gberard.tournament.generated.model.GameOutcome;

public final class GameMapper {

    public static com.gberard.tournament.generated.model.Game toApi(com.gberard.tournament.domain.model.Game game) {
        return new com.gberard.tournament.generated.model.Game()
                .id(game.id())
                .phase(PhaseMapper.toApi(game.phase()))
                .phasePath(game.phasePath().stream().map(PhaseMapper::toApi).toList())
                .court(game.court())
                .position(game.position())
                .contestants(game.contestants().stream().map(GameMapper::toApi).toList())
                .referee(game.refereeId().map(TeamMapper::toApi).orElse(null))
                .time(game.time() == null ? null : game.time().atOffset(java.time.ZoneOffset.UTC))
                .status(com.gberard.tournament.generated.model.GameStatus.valueOf(game.status().name()))
                .score(game.score().map(GameScoreMapper::toApi).orElse(null));
    }

    private static GameContestantSlot toApi(ContestantSlot contestant) {
        var slot = new GameContestantSlot();
        if (contestant.team() != null) {
            slot.team(TeamMapper.toApi(contestant.team()));
        }
        var rule = contestant.rule();
        if (rule != null) {
            slot.rule(new com.gberard.tournament.generated.model.GameOutcomeRule(
                    rule.sourceGameId(), GameOutcome.valueOf(rule.outcome().name())));
        }
        return slot;
    }

    public static GameService.Command toCommand(String phaseId, OffsetDateTime time, String court,
                                                List<GameContestantChoice> contestants, String refereeId) {
        return new GameService.Command(phaseId, time == null ? null : time.toLocalDateTime(), court,
                contestants.stream().map(GameMapper::toChoice).toList(), refereeId);
    }

    private static GameService.ContestantChoice toChoice(GameContestantChoice choice) {
        if (choice == null) {
            return null;
        }
        var rule = choice.getRule();
        return new GameService.ContestantChoice(choice.getTeamId(), rule == null ? null :
                new GameOutcomeRule(rule.getSourceGameId(), GameOutcomeRule.Outcome.valueOf(rule.getOutcome().name())));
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

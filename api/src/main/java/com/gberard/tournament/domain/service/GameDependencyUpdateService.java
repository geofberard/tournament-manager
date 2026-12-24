package com.gberard.tournament.domain.service;

import com.gberard.tournament.domain.exception.GameWriteException;
import com.gberard.tournament.domain.model.ContestantSlot;
import com.gberard.tournament.domain.model.Game;
import com.gberard.tournament.domain.model.GameBuilder;
import com.gberard.tournament.domain.model.GameOutcomeRule;
import com.gberard.tournament.domain.model.Team;
import com.gberard.tournament.domain.port.output.GameRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

import static com.gberard.tournament.domain.exception.GameWriteException.Reason.GAME_NOT_FOUND;

@Service
public class GameDependencyUpdateService {

    private final GameRepository gameRepository;

    public GameDependencyUpdateService(GameRepository gameRepository) {
        this.gameRepository = gameRepository;
    }

    public Game updateFromSources(Game game) {
        List<ContestantSlot> updated = game.contestants().stream().map(slot -> {
            if (slot.rule() == null) {
                return slot;
            }
            String sourceId = slot.rule().sourceGameId();
            Game source = gameRepository.findById(sourceId).orElseThrow(() ->
                    new GameWriteException(GAME_NOT_FOUND, "Unknown game " + sourceId));
            Team team = teamForOutcome(source, slot.rule().outcome()).orElse(null);
            return new ContestantSlot(team, slot.rule());
        }).toList();
        if (updated.equals(game.contestants())) {
            return game;
        }
        GameBuilder builder = GameBuilder.from(game).contestants(updated);
        if (!game.hasSameTeams(updated)) {
            builder.eraseScore();
        }
        return builder.build();
    }

    private Optional<Team> teamForOutcome(Game source, GameOutcomeRule.Outcome outcome) {
        var score = source.score().orElse(null);
        if (score == null || source.teams().size() != 2) {
            return Optional.empty();
        }
        Team first = source.teams().get(0);
        Team second = source.teams().get(1);
        int firstPoints = score.getPointFor(first);
        int secondPoints = score.getPointFor(second);
        if (firstPoints == secondPoints) {
            return Optional.empty();
        }
        boolean firstWins = firstPoints > secondPoints;
        return Optional.of(outcome == GameOutcomeRule.Outcome.WINNER
                ? (firstWins ? first : second) : (firstWins ? second : first));
    }
}

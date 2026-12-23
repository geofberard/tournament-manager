package com.gberard.tournament.domain.port.input;

import com.gberard.tournament.domain.model.Game;
import com.gberard.tournament.domain.model.GameOutcomeRule;
import com.gberard.tournament.domain.model.Phase;
import com.gberard.tournament.domain.model.Team;
import com.gberard.tournament.domain.model.score.SimpleScore;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface GameService {

    record ContestantChoice(String teamId, GameOutcomeRule rule) {}

    record Command(String phaseId, LocalDateTime time, String court, List<ContestantChoice> contestants,
                   String refereeId) {}

    Game create(Command command);

    Game update(String gameId, Command command);

    Game update(Game game);

    SimpleScore updateScore(String gameId, SimpleScore score);

    void deleteScore(String gameId);

    void delete(String gameId);

    Optional<Game> findById(String id);

    List<Game> findAll();

    List<Game> findByTeam(Team team);

    List<Game> findByPhase(Phase phase);

}

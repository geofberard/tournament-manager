package com.gberard.tournament.domain.port.input;

import com.gberard.tournament.domain.model.Game;
import com.gberard.tournament.domain.model.Phase;
import com.gberard.tournament.domain.model.Team;
import com.gberard.tournament.domain.model.score.SimpleScore;

import java.util.List;
import java.util.Optional;

public interface GameService {

    Game create(Game game);

    Game update(Game game);

    SimpleScore updateScore(String gameId, SimpleScore score);

    void deleteScore(String gameId);

    boolean delete(Game game);

    Optional<Game> findById(String id);

    List<Game> findAll();

    List<Game> findByTeam(Team team);

    List<Game> findByPhase(Phase phase);

}

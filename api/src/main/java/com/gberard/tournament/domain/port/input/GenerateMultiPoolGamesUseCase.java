package com.gberard.tournament.domain.port.input;

import com.gberard.tournament.domain.model.Game;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

public interface GenerateMultiPoolGamesUseCase {

    List<Game> generate(Command command);

    record Command(
            String parentPhaseId,
            LocalDateTime startTime,
            Duration gameDuration,
            Duration breakDuration,
            List<String> teamIds,
            boolean randomizeTeams,
            int teamsPerPool,
            boolean assignReferees,
            List<Pool> pools
    ) {}

    record Pool(String name, String court) {}
}

package com.gberard.tournament.domain.port.input;

import com.gberard.tournament.domain.model.Game;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

public interface GeneratePoolGamesUseCase {

    List<Game> generate(Command command);

    record Command(
            String parentPhaseId,
            String name,
            LocalDateTime startTime,
            Duration gameDuration,
            Duration breakDuration,
            String court,
            Set<String> teamIds,
            boolean assignReferees
    ) {}
}

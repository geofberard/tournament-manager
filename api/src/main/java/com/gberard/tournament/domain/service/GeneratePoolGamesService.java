package com.gberard.tournament.domain.service;

import com.gberard.tournament.domain.model.Game;
import com.gberard.tournament.domain.model.Phase;
import com.gberard.tournament.domain.model.PhaseType;
import com.gberard.tournament.domain.model.Team;
import com.gberard.tournament.domain.port.input.GeneratePoolGamesUseCase;
import com.gberard.tournament.domain.port.output.GameRepository;
import com.gberard.tournament.domain.port.output.PhaseRepository;
import com.gberard.tournament.domain.port.output.TeamRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.NoSuchElementException;

@Service
public class GeneratePoolGamesService implements GeneratePoolGamesUseCase {

    private final PhaseRepository phaseRepository;
    private final TeamRepository teamRepository;
    private final GameRepository gameRepository;
    private final PoolGamePlanningService poolGamePlanningService;

    public GeneratePoolGamesService(
            PhaseRepository phaseRepository,
            TeamRepository teamRepository,
            GameRepository gameRepository,
            PoolGamePlanningService poolGamePlanningService
    ) {
        this.phaseRepository = phaseRepository;
        this.teamRepository = teamRepository;
        this.gameRepository = gameRepository;
        this.poolGamePlanningService = poolGamePlanningService;
    }

    @Override
    @Transactional
    public List<Game> generate(Command command) {
        Phase phase = phaseRepository.findByIdForUpdate(command.phaseId())
                .orElseThrow(() -> new NoSuchElementException("Unknown phase " + command.phaseId()));
        validate(command, phase);

        if (gameRepository.existsByPhaseId(phase.id())) {
            throw new IllegalArgumentException("Phase " + phase.id() + " already contains games");
        }

        List<Team> teams = command.teamIds().stream()
                .map(id -> teamRepository.findById(id)
                        .orElseThrow(() -> new NoSuchElementException("Unknown team " + id)))
                .toList();

        return poolGamePlanningService.plan(
                        phase,
                        teams,
                        command.startTime(),
                        command.gameDuration(),
                        command.breakDuration(),
                        command.court(),
                        command.assignReferees()
                ).stream()
                .map(gameRepository::save)
                .toList();
    }

    private void validate(Command command, Phase phase) {
        if (phase.type().orElse(null) != PhaseType.POOL) {
            throw new IllegalArgumentException("Games can only be generated for a pool phase");
        }
        if (command.teamIds().size() < 2) {
            throw new IllegalArgumentException("At least two teams are required");
        }
        if (command.assignReferees() && command.teamIds().size() < 3) {
            throw new IllegalArgumentException("At least three teams are required to assign team referees");
        }
        if (command.startTime() == null) {
            return;
        }
        if (command.gameDuration() == null) {
            throw new IllegalArgumentException("Game duration is required when start time is provided");
        }
        if (command.breakDuration() == null) {
            throw new IllegalArgumentException("Break duration is required when start time is provided");
        }
        if (command.gameDuration().isZero() || command.gameDuration().isNegative()) {
            throw new IllegalArgumentException("Game duration must be positive");
        }
        if (command.breakDuration().isNegative()) {
            throw new IllegalArgumentException("Break duration must not be negative");
        }
    }
}

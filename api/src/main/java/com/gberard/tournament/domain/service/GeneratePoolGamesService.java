package com.gberard.tournament.domain.service;

import com.gberard.tournament.domain.model.Game;
import com.gberard.tournament.domain.model.Phase;
import com.gberard.tournament.domain.model.PhaseType;
import com.gberard.tournament.domain.model.Team;
import com.gberard.tournament.domain.port.input.GenerateMultiPoolGamesUseCase;
import com.gberard.tournament.domain.port.input.GenerateMultiPoolGamesUseCase.Pool;
import com.gberard.tournament.domain.port.input.GeneratePoolGamesUseCase;
import com.gberard.tournament.domain.port.output.GameRepository;
import com.gberard.tournament.domain.port.output.PhaseRepository;
import com.gberard.tournament.domain.port.output.TeamRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;
import java.util.Set;

@Service
public class GeneratePoolGamesService implements GeneratePoolGamesUseCase, GenerateMultiPoolGamesUseCase {

    private final PhaseRepository phaseRepository;
    private final TeamRepository teamRepository;
    private final GameRepository gameRepository;
    private final PoolGamePlanningService poolGamePlanningService;
    private final TeamOrderRandomizer teamOrderRandomizer;

    public GeneratePoolGamesService(
            PhaseRepository phaseRepository,
            TeamRepository teamRepository,
            GameRepository gameRepository,
            PoolGamePlanningService poolGamePlanningService,
            TeamOrderRandomizer teamOrderRandomizer
    ) {
        this.phaseRepository = phaseRepository;
        this.teamRepository = teamRepository;
        this.gameRepository = gameRepository;
        this.poolGamePlanningService = poolGamePlanningService;
        this.teamOrderRandomizer = teamOrderRandomizer;
    }

    @Override
    @Transactional
    public List<Game> generate(GeneratePoolGamesUseCase.Command command) {
        return generatePools(new GenerateMultiPoolGamesUseCase.Command(
                command.parentPhaseId(), command.startTime(), command.gameDuration(), command.breakDuration(),
                command.teamIds().stream().toList(), false, command.teamIds().size(), command.assignReferees(),
                List.of(new Pool(command.name(), command.court()))
        ));
    }

    @Override
    @Transactional
    public List<Game> generate(GenerateMultiPoolGamesUseCase.Command command) {
        return generatePools(command);
    }

    private List<Game> generatePools(GenerateMultiPoolGamesUseCase.Command command) {
        validate(command);

        Phase parent = phaseRepository.findByIdForUpdate(command.parentPhaseId())
                .orElseThrow(() -> new NoSuchElementException("Unknown phase " + command.parentPhaseId()));
        List<Phase> siblings = phaseRepository.findByParentId(parent.id());
        Set<String> siblingNames = new HashSet<>();
        siblings.forEach(phase -> siblingNames.add(phase.name().strip()));
        for (Pool pool : command.pools()) {
            String name = pool.name().strip();
            if (!siblingNames.add(name)) {
                throw new IllegalArgumentException("Duplicate pool name: " + name);
            }
        }

        List<Team> teams = command.teamIds().stream()
                .map(id -> teamRepository.findById(id)
                        .orElseThrow(() -> new NoSuchElementException("Unknown team " + id)))
                .toList();
        List<Team> assignedTeams = command.randomizeTeams() ? teamOrderRandomizer.shuffle(teams) : teams;

        int order = siblings.stream().mapToInt(Phase::order).max().orElse(0);
        List<Game> games = new ArrayList<>();
        for (int index = 0; index < command.pools().size(); index++) {
            Pool pool = command.pools().get(index);
            Phase phase = phaseRepository.save(new Phase(
                    null, Optional.of(parent.id()), pool.name().strip(), null, ++order, Optional.of(PhaseType.POOL)
            ));
            int firstTeam = index * command.teamsPerPool();
            List<Team> poolTeams = assignedTeams.subList(firstTeam, firstTeam + command.teamsPerPool());
            List<Game> plannedGames = poolGamePlanningService.plan(
                    phase, poolTeams, command.startTime(), command.gameDuration(), command.breakDuration(),
                    pool.court().strip(), command.assignReferees()
            );
            plannedGames.forEach(game -> games.add(gameRepository.save(game)));
        }
        return games;
    }

    private void validate(GenerateMultiPoolGamesUseCase.Command command) {
        if (command.teamsPerPool() < 2) {
            throw new IllegalArgumentException("At least two teams per pool are required");
        }
        if (command.assignReferees() && command.teamsPerPool() < 3) {
            throw new IllegalArgumentException("At least three teams per pool are required to assign team referees");
        }

        int teamCount = command.teamIds().size();
        if (teamCount == 0 || teamCount % command.teamsPerPool() != 0
                || command.pools().size() != teamCount / command.teamsPerPool()) {
            throw new IllegalArgumentException("The number of teams must equal the number of pools times teamsPerPool");
        }
        if (command.teamIds().stream().anyMatch(id -> id == null || id.isBlank())
                || new HashSet<>(command.teamIds()).size() != teamCount) {
            throw new IllegalArgumentException("Team identifiers must be non-blank and distinct");
        }
        for (Pool pool : command.pools()) {
            if (pool == null || pool.name() == null || pool.name().isBlank()
                    || pool.court() == null || pool.court().isBlank()) {
                throw new IllegalArgumentException("Every pool requires a name and a court");
            }
        }

        if (command.startTime() != null && (command.gameDuration() == null || command.breakDuration() == null)) {
            throw new IllegalArgumentException("Match and break durations are required when startTime is provided");
        }
        if (command.gameDuration() != null && (command.gameDuration().isZero() || command.gameDuration().isNegative())) {
            throw new IllegalArgumentException("Match duration must be positive");
        }
        if (command.breakDuration() != null && command.breakDuration().isNegative()) {
            throw new IllegalArgumentException("Break duration must not be negative");
        }
    }
}

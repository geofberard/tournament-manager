package com.gberard.tournament.domain.service;

import com.gberard.tournament.domain.exception.GameWriteException;
import com.gberard.tournament.domain.model.ContestantSlot;
import com.gberard.tournament.domain.model.Game;
import com.gberard.tournament.domain.model.GameBuilder;
import com.gberard.tournament.domain.model.GameOutcomeRule;
import com.gberard.tournament.domain.model.Phase;
import com.gberard.tournament.domain.model.Team;
import com.gberard.tournament.domain.model.score.SimpleScore;
import com.gberard.tournament.domain.port.input.GameService;
import com.gberard.tournament.domain.port.output.GameRepository;
import com.gberard.tournament.domain.port.output.PhaseRepository;
import com.gberard.tournament.domain.port.output.TeamRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;

import static com.gberard.tournament.domain.exception.GameWriteException.Reason.*;

@Service
public class GameServiceImpl implements GameService {

    private final GameRepository gameRepository;
    private final PhaseRepository phaseRepository;
    private final TeamRepository teamRepository;
    private final GameDependencyUpdateService dependencyUpdateService;

    public GameServiceImpl(GameRepository gameRepository, PhaseRepository phaseRepository, TeamRepository teamRepository,
                           GameDependencyUpdateService dependencyUpdateService) {
        this.gameRepository = gameRepository;
        this.phaseRepository = phaseRepository;
        this.teamRepository = teamRepository;
        this.dependencyUpdateService = dependencyUpdateService;
    }

    @Override
    @Transactional
    public Game create(Command command) {
        return save(command, null);
    }

    @Override
    @Transactional
    public Game update(String gameId, Command command) {
        return save(command, requireGame(gameId));
    }

    private Game save(Command command, Game existing) {
        if (command.contestants() == null || command.contestants().size() != 2
                || command.contestants().stream().anyMatch(Objects::isNull)) {
            throw new GameWriteException(INVALID_CONTESTANTS, "Provide two contestants");
        }
        Phase phase = phaseRepository.findById(command.phaseId()).orElseThrow(() ->
                new GameWriteException(PHASE_NOT_FOUND, "Unknown phase " + command.phaseId()));
        var contestants = new ArrayList<ContestantSlot>();
        var visited = new HashSet<String>();
        for (var choice : command.contestants()) {
            var rule = choice.rule();
            if ((choice.teamId() == null) == (rule == null)) {
                throw new GameWriteException(INVALID_CONTESTANTS, "Choose either a team or an outcome rule");
            }
            Team team = null;
            if (rule == null) {
                team = requireTeam(choice.teamId());
            } else {
                validateSource(rule, existing, visited);
                if (existing != null) {
                    var previous = existing.contestants().get(contestants.size());
                    if (rule.equals(previous.rule())) {
                        team = previous.team();
                    }
                }
            }
            contestants.add(new ContestantSlot(team, rule));
        }

        GameBuilder builder = existing == null ? GameBuilder.newBuilder() : GameBuilder.from(existing);
        if (existing != null && existing.score().isPresent() && !existing.hasSameTeams(contestants)) {
            builder.eraseScore();
        }
        Game game = builder.phase(phase).time(command.time()).court(command.court())
                .contestants(contestants).refereeId(Optional.ofNullable(command.refereeId()).map(this::requireTeam))
                .build();
        return saveAndPropagate(dependencyUpdateService.updateFromSources(game));
    }

    private Team requireTeam(String id) {
        return teamRepository.findById(id).orElseThrow(() -> new GameWriteException(TEAM_NOT_FOUND, "Unknown team " + id));
    }

    private void validateSource(GameOutcomeRule rule, Game existing, Set<String> visited) {
        if (rule == null || !visited.add(rule.sourceGameId())) {
            return;
        }
        String id = rule.sourceGameId();
        if (existing != null && id.equals(existing.id())) {
            throw new GameWriteException(GAME_DEPENDENCY_CYCLE, "A game cannot depend on its own outcome");
        }
        Game source = gameRepository.findById(id).orElseThrow(() ->
                new GameWriteException(SOURCE_GAME_NOT_FOUND, "Unknown source game " + id));
        if (existing != null) {
            source.contestants().forEach(slot -> validateSource(slot.rule(), existing, visited));
        }
    }

    @Override
    public Game update(Game game) {
        return gameRepository.save(validatePosition(game));
    }

    @Override
    @Transactional
    public SimpleScore updateScore(String gameId, SimpleScore score) {
        Game game = requireGame(gameId);
        return saveAndPropagate(game.withScore(score)).score().orElseThrow();
    }

    @Override
    @Transactional
    public void deleteScore(String gameId) {
        saveAndPropagate(requireGame(gameId).withoutScore());
    }

    private Game saveAndPropagate(Game game) {
        Game saved = gameRepository.save(game);
        propagate(saved);
        return saved;
    }

    private void propagate(Game source) {
        for (Game dependent : gameRepository.findBySourceGameId(source.id())) {
            Game updated = dependencyUpdateService.updateFromSources(dependent);
            if (!updated.equals(dependent)) {
                propagate(gameRepository.save(updated));
            }
        }
    }

    private Game requireGame(String gameId) {
        return gameRepository.findById(gameId).orElseThrow(() ->
                new GameWriteException(GAME_NOT_FOUND, "Unknown game " + gameId));
    }

    @Override
    @Transactional
    public void delete(String gameId) {
        requireGame(gameId);
        if (gameRepository.isSourceGame(gameId)) {
            throw new GameWriteException(GAME_IN_USE, "Another game uses the outcome of this game");
        }
        gameRepository.deleteById(gameId);
    }

    @Override
    public Optional<Game> findById(String id) {
        return gameRepository.findById(id);
    }

    @Override
    public List<Game> findByTeam(Team searchedTeam) {
        return gameRepository.findByTeamId(searchedTeam.id());
    }

    @Override
    public List<Game> findByPhase(Phase phase) {
        return gameRepository.findByPhaseId(phase.id());
    }

    @Override
    public List<Game> findAll() {
        return gameRepository.findAll().stream()
                .sorted(Comparator.comparing(Game::position, Comparator.nullsLast(Long::compareTo)))
                .toList();
    }

    private Game validatePosition(Game game) {
        if (game.position() <= 0) {
            throw new IllegalArgumentException("position must be positive");
        }

        return game;
    }
}

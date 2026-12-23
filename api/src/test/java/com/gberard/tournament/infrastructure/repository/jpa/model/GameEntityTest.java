package com.gberard.tournament.infrastructure.repository.jpa.model;

import com.gberard.tournament.domain.model.ContestantSlot;
import com.gberard.tournament.domain.model.Game;
import com.gberard.tournament.domain.model.Phase;
import com.gberard.tournament.domain.model.PhaseType;
import com.gberard.tournament.domain.model.Team;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

class GameEntityTest {

    @Test
    void shouldKeepPhaseWhenMappingGameToEntityAndBack() {
        // GIVEN
        Phase rootPhase = new Phase("phase_1", "Brassage", "Matchs de poule", 1, PhaseType.POOL);
        Phase phase = new Phase(
                "phase_2",
                Optional.of(rootPhase.id()),
                "Poule A",
                null,
                1,
                Optional.empty());
        Game game = new Game(
                null,
                List.of(rootPhase, phase),
                LocalDateTime.of(2026, 6, 11, 18, 30),
                "Terrain 1",
                1000L,
                List.of(new ContestantSlot(new Team("team_1", "Tigres"), null), new ContestantSlot(new Team("team_2", "Lynx"), null)),
                Optional.empty(),
                com.gberard.tournament.domain.model.GameStatus.SCHEDULED,
                Optional.empty()
        );

        // WHEN
        Game mappedGame = GameEntity.toDomain(GameEntity.toEntity(game));

        // THEN
        assertThat(mappedGame.phase()).isEqualTo(phase);
        assertThat(mappedGame.phasePath()).containsExactly(phase);
    }
}

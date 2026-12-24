package com.gberard.tournament.infrastructure.repository.jpa;

import com.gberard.tournament.infrastructure.repository.jpa.model.GameEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

@Repository
public interface JpaGameRepository extends JpaRepository<GameEntity, String> {

    @Query("""
            select count(g) > 0 from game g
            join g.slots slot join slot.team team
            where team.id = :teamId
            """)
    boolean existsByTeamId(String teamId);

    boolean existsByPhaseId(String phaseId);

    @Query("""
            select distinct g from game g
            join g.slots slot join slot.team team
            where team.id = :teamId
            """)
    List<GameEntity> findByTeamId(String teamId);

    List<GameEntity> findByPhaseId(String phaseId);

    @Query("""
            select distinct g from game g
            join g.slots slot join slot.team team
            where g.phaseId = :phaseId and team.id = :teamId
            """)
    List<GameEntity> findByTeamIdAndPhaseId(String teamId, String phaseId);

    @Query("""
            select count(g) > 0 from game g join g.slots slot
            where slot.sourceGameId = :gameId
            """)
    boolean isSourceGame(String gameId);

    @Query("select distinct g from game g join g.slots slot where slot.sourceGameId = :gameId")
    List<GameEntity> findBySourceGameId(String gameId);

}

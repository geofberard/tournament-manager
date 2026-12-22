package com.gberard.tournament.infrastructure.repository.jpa;

import com.gberard.tournament.infrastructure.repository.jpa.model.PhaseEntity;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface JpaPhaseRepository extends JpaRepository<PhaseEntity, String> {

    List<PhaseEntity> findAllByOrderByDisplayOrderAsc();

    List<PhaseEntity> findByParentId(String parentId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from phase p where p.id = :id")
    Optional<PhaseEntity> findByIdForUpdate(@Param("id") String id);
}

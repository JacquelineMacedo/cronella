package dev.jacquetech.cronella.routine;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RoutineSessionRepository extends JpaRepository<RoutineSession, UUID> {

    List<RoutineSession> findByPlanIdOrderByDateAsc(UUID planId);

    Optional<RoutineSession> findByIdAndPlanId(UUID id, UUID planId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from RoutineSession s where s.planId = :planId")
    void deleteByPlanId(@Param("planId") UUID planId);
}

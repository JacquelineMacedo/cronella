package dev.jacquetech.cronella.routine;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RoutinePlanRepository extends JpaRepository<RoutinePlan, UUID> {

    Optional<RoutinePlan> findBySessionId(UUID sessionId);
}

package dev.jacquetech.cronella.product;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductRepository extends JpaRepository<Product, UUID> {

    List<Product> findBySessionIdOrderByCreatedAtAscIdAsc(UUID sessionId);

    List<Product> findBySessionIdIn(Collection<UUID> sessionIds);

    Optional<Product> findByIdAndSessionId(UUID id, UUID sessionId);
}

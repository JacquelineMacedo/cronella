package dev.jacquetech.cronella.session;

import dev.jacquetech.cronella.config.CronellaProperties;
import dev.jacquetech.cronella.product.Product;
import dev.jacquetech.cronella.product.ProductRepository;
import dev.jacquetech.cronella.upload.PhotoStorage;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Retenção: apaga sessões de demonstração paradas há mais de N dias, com produtos, planos
 * (via ON DELETE CASCADE) e as fotos no disco.
 */
@Component
public class SessionCleanupJob {

    private static final Logger log = LoggerFactory.getLogger(SessionCleanupJob.class);

    private final DemoSessionRepository sessions;
    private final ProductRepository products;
    private final PhotoStorage storage;
    private final CronellaProperties properties;
    private final Clock clock;

    public SessionCleanupJob(DemoSessionRepository sessions, ProductRepository products, PhotoStorage storage,
                             CronellaProperties properties, Clock clock) {
        this.sessions = sessions;
        this.products = products;
        this.storage = storage;
        this.properties = properties;
        this.clock = clock;
    }

    @Scheduled(cron = "0 30 3 * * *", zone = "${cronella.zone}")
    @Transactional
    public int purgeExpired() {
        Instant limit = clock.instant().minus(Duration.ofDays(properties.sessionRetentionDays()));
        List<DemoSession> expired = sessions.findByLastSeenAtBefore(limit);
        if (expired.isEmpty()) {
            return 0;
        }
        List<Product> orphanProducts = products.findBySessionIdIn(expired.stream().map(DemoSession::getId).toList());
        sessions.deleteAll(expired);
        sessions.flush();
        orphanProducts.forEach(p -> storage.delete(p.getPhotoKey()));
        log.info("Retenção: {} sessões de demonstração removidas", expired.size());
        return expired.size();
    }
}

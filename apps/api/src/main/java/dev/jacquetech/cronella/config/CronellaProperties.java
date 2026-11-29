package dev.jacquetech.cronella.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Configurações da Cronella, todas sobrescritas por variáveis de ambiente (ver application.yml).
 */
@ConfigurationProperties("cronella")
public record CronellaProperties(
        String uploadsDir,
        long maxUploadBytes,
        List<String> corsAllowedOrigins,
        boolean cookieSecure,
        int sessionRetentionDays,
        String zone
) {
}

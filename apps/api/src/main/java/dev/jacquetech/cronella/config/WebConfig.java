package dev.jacquetech.cronella.config;

import java.time.Clock;
import java.time.ZoneId;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final CronellaProperties properties;

    public WebConfig(CronellaProperties properties) {
        this.properties = properties;
    }

    /**
     * Em produção o Nginx serve frontend e API na mesma origem, então o CORS só importa no
     * desenvolvimento local (Vite na porta 5173). A lista é restrita e vem do ambiente.
     */
    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOrigins(properties.corsAllowedOrigins().toArray(String[]::new))
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE")
                .allowCredentials(true)
                .maxAge(3600);
    }

    @Bean
    public Clock clock() {
        return Clock.system(ZoneId.of(properties.zone()));
    }
}

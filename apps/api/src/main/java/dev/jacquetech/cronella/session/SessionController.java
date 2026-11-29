package dev.jacquetech.cronella.session;

import dev.jacquetech.cronella.config.CronellaProperties;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/session")
@Tag(name = "Sessão de demonstração")
public class SessionController {

    public record SessionResponse(boolean demo, Instant createdAt, int retentionDays) {
    }

    private final DemoSessionRepository sessions;
    private final CronellaProperties properties;
    private final Clock clock;

    public SessionController(DemoSessionRepository sessions, CronellaProperties properties, Clock clock) {
        this.sessions = sessions;
        this.properties = properties;
        this.clock = clock;
    }

    @GetMapping
    @Transactional
    @Operation(summary = "Retorna a sessão atual ou cria uma nova sessão anônima (cookie HttpOnly)")
    public ResponseEntity<SessionResponse> current(HttpServletRequest request) {
        Instant now = clock.instant();
        DemoSession session = SessionFilter.readSessionId(request)
                .flatMap(sessions::findById)
                .orElseGet(() -> sessions.save(new DemoSession(UUID.randomUUID(), now)));
        session.touch(now);

        ResponseCookie cookie = ResponseCookie.from(SessionFilter.COOKIE, session.getId().toString())
                .httpOnly(true)
                .secure(properties.cookieSecure())
                .sameSite("Lax")
                .path("/api")
                .maxAge(Duration.ofDays(properties.sessionRetentionDays()))
                .build();

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(new SessionResponse(true, session.getCreatedAt(), properties.sessionRetentionDays()));
    }
}

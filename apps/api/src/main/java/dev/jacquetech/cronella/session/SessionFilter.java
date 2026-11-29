package dev.jacquetech.cronella.session;

import com.fasterxml.jackson.databind.ObjectMapper;
import dev.jacquetech.cronella.common.ApiError;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Exige o cookie da sessão de demonstração em toda rota de dados (/api/v1/**), exceto na
 * própria rota que cria a sessão e na documentação OpenAPI. O id validado vai para um atributo
 * da requisição, e cada consulta filtra por ele: uma sessão nunca enxerga dados de outra.
 */
@Component
public class SessionFilter extends OncePerRequestFilter {

    public static final String COOKIE = "cronella_sid";
    public static final String ATTR = "cronellaSessionId";
    private static final Duration TOUCH_INTERVAL = Duration.ofHours(1);

    private final DemoSessionRepository sessions;
    private final ObjectMapper objectMapper;
    private final Clock clock;

    public SessionFilter(DemoSessionRepository sessions, ObjectMapper objectMapper, Clock clock) {
        this.sessions = sessions;
        this.objectMapper = objectMapper;
        this.clock = clock;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        if (!path.startsWith("/api/v1/")) {
            return true;
        }
        if (HttpMethod.OPTIONS.matches(request.getMethod())) {
            return true;
        }
        return path.equals("/api/v1/session") || path.startsWith("/api/v1/openapi");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        Optional<DemoSession> session = readSessionId(request).flatMap(sessions::findById);
        if (session.isEmpty()) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setCharacterEncoding("UTF-8");
            objectMapper.writeValue(response.getWriter(),
                    ApiError.of("NO_SESSION", "Sua sessão expirou. Recarregue a página para começar de novo."));
            return;
        }
        DemoSession current = session.get();
        Instant now = clock.instant();
        if (current.getLastSeenAt().plus(TOUCH_INTERVAL).isBefore(now)) {
            current.touch(now);
            sessions.save(current);
        }
        request.setAttribute(ATTR, current.getId());
        chain.doFilter(request, response);
    }

    public static Optional<UUID> readSessionId(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return Optional.empty();
        }
        for (Cookie cookie : cookies) {
            if (COOKIE.equals(cookie.getName())) {
                try {
                    return Optional.of(UUID.fromString(cookie.getValue()));
                } catch (IllegalArgumentException ignored) {
                    return Optional.empty();
                }
            }
        }
        return Optional.empty();
    }
}

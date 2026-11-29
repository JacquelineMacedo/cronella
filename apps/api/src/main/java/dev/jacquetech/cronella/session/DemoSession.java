package dev.jacquetech.cronella.session;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

/**
 * Sessão de demonstração anônima. Não há login no EP 01: os dados ficam presos a um cookie
 * HttpOnly e são apagados depois de um período sem uso.
 */
@Entity
@Table(name = "demo_sessions")
public class DemoSession {

    @Id
    private UUID id;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "last_seen_at", nullable = false)
    private Instant lastSeenAt;

    protected DemoSession() {
    }

    public DemoSession(UUID id, Instant now) {
        this.id = id;
        this.createdAt = now;
        this.lastSeenAt = now;
    }

    public UUID getId() {
        return id;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getLastSeenAt() {
        return lastSeenAt;
    }

    public void touch(Instant now) {
        this.lastSeenAt = now;
    }
}

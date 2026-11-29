package dev.jacquetech.cronella.routine;

import dev.jacquetech.cronella.product.Category;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/** Um dia de lavagem do plano, com a etapa e o produto indicados. */
@Entity
@Table(name = "routine_sessions")
public class RoutineSession {

    @Id
    private UUID id;

    @Column(name = "plan_id", nullable = false, updatable = false)
    private UUID planId;

    @Column(name = "session_date", nullable = false)
    private LocalDate date;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private Category category;

    /** Pode virar null sozinho: a FK usa ON DELETE SET NULL quando o produto é excluído. */
    @Column(name = "product_id")
    private UUID productId;

    @Column(nullable = false, length = 200)
    private String reason;

    @Column(nullable = false)
    private boolean manual;

    @Column(name = "completed_at")
    private Instant completedAt;

    protected RoutineSession() {
    }

    public RoutineSession(UUID id, UUID planId, LocalDate date, Category category, UUID productId, String reason) {
        this.id = id;
        this.planId = planId;
        this.date = date;
        this.category = category;
        this.productId = productId;
        this.reason = reason;
    }

    public void editManually(Category category, UUID productId) {
        this.category = category;
        this.productId = productId;
        this.reason = category == null ? "Ajustado por você: só lavagem" : "Ajustado por você";
        this.manual = true;
    }

    public void setCompleted(boolean completed, Instant now) {
        this.completedAt = completed ? now : null;
    }

    public UUID getId() {
        return id;
    }

    public UUID getPlanId() {
        return planId;
    }

    public LocalDate getDate() {
        return date;
    }

    public Category getCategory() {
        return category;
    }

    public UUID getProductId() {
        return productId;
    }

    public String getReason() {
        return reason;
    }

    public boolean isManual() {
        return manual;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }
}

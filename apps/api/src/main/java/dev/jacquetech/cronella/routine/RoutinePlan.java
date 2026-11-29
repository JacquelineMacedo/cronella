package dev.jacquetech.cronella.routine;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "routine_plans")
public class RoutinePlan {

    @Id
    private UUID id;

    @Column(name = "session_id", nullable = false, updatable = false, unique = true)
    private UUID sessionId;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(nullable = false)
    private short weeks;

    /** Dias de lavagem no padrão ISO (1 = segunda ... 7 = domingo). */
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "wash_days", joinColumns = @JoinColumn(name = "plan_id"))
    @Column(name = "day_of_week", nullable = false)
    private Set<Short> washDays = new HashSet<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected RoutinePlan() {
    }

    public RoutinePlan(UUID id, UUID sessionId, Instant now) {
        this.id = id;
        this.sessionId = sessionId;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public void reschedule(LocalDate startDate, int weeks, Set<DayOfWeek> days, Instant now) {
        this.startDate = startDate;
        this.weeks = (short) weeks;
        this.washDays.clear();
        for (DayOfWeek day : days) {
            this.washDays.add((short) day.getValue());
        }
        this.updatedAt = now;
    }

    public Set<DayOfWeek> washDaysOfWeek() {
        Set<DayOfWeek> days = EnumSet.noneOf(DayOfWeek.class);
        for (Short value : washDays) {
            days.add(DayOfWeek.of(value));
        }
        return days;
    }

    public UUID getId() {
        return id;
    }

    public UUID getSessionId() {
        return sessionId;
    }

    public LocalDate getStartDate() {
        return startDate;
    }

    public int getWeeks() {
        return weeks;
    }
}

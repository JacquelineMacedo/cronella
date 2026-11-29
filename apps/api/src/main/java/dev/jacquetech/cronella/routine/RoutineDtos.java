package dev.jacquetech.cronella.routine;

import dev.jacquetech.cronella.product.Category;
import dev.jacquetech.cronella.product.ProductResponse;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/** Contratos JSON da rotina. */
public final class RoutineDtos {

    private RoutineDtos() {
    }

    /** Dias de lavagem no padrão ISO: 1 = segunda ... 7 = domingo. */
    public record WashDaysRequest(
            @NotEmpty(message = "Escolha pelo menos um dia de lavagem.")
            @Size(max = 7, message = "São no máximo 7 dias.")
            List<@NotNull @Min(1) @Max(7) Integer> washDays
    ) {
    }

    public record SessionEditRequest(Category category, UUID productId) {
    }

    public record CompletionRequest(@NotNull Boolean completed) {
    }

    public record SessionResponse(
            UUID id,
            LocalDate date,
            Category category,
            String categoryLabel,
            String reason,
            boolean manual,
            boolean completed,
            ProductResponse product,
            boolean productMissing
    ) {
    }

    public record PreviewSession(LocalDate date, Category category, String categoryLabel, String productName,
                                 String reason) {
    }

    public record PreviewResponse(
            LocalDate startDate,
            LocalDate endDate,
            List<Integer> washDays,
            int totalSessions,
            long hydration,
            long nutrition,
            long reconstruction,
            long washOnly,
            List<PreviewSession> sessions,
            List<String> warnings,
            List<String> rules
    ) {
    }

    public record RoutineResponse(
            UUID planId,
            LocalDate startDate,
            LocalDate endDate,
            int weeks,
            List<Integer> washDays,
            List<SessionResponse> sessions,
            List<String> warnings,
            List<String> rules
    ) {
    }

    public record TodayResponse(LocalDate date, boolean washDay, SessionResponse session, SessionResponse next) {
    }
}

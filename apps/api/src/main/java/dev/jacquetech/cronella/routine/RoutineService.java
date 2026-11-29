package dev.jacquetech.cronella.routine;

import dev.jacquetech.cronella.common.ApiException;
import dev.jacquetech.cronella.product.Category;
import dev.jacquetech.cronella.product.Product;
import dev.jacquetech.cronella.product.ProductRepository;
import dev.jacquetech.cronella.product.ProductResponse;
import dev.jacquetech.cronella.routine.RoutineDtos.PreviewResponse;
import dev.jacquetech.cronella.routine.RoutineDtos.PreviewSession;
import dev.jacquetech.cronella.routine.RoutineDtos.RoutineResponse;
import dev.jacquetech.cronella.routine.RoutineDtos.SessionResponse;
import dev.jacquetech.cronella.routine.RoutineDtos.TodayResponse;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RoutineService {

    private final RoutinePlanner planner;
    private final RoutinePlanRepository plans;
    private final RoutineSessionRepository sessions;
    private final ProductRepository products;
    private final Clock clock;

    public RoutineService(RoutinePlanner planner, RoutinePlanRepository plans, RoutineSessionRepository sessions,
                          ProductRepository products, Clock clock) {
        this.planner = planner;
        this.plans = plans;
        this.sessions = sessions;
        this.products = products;
        this.clock = clock;
    }

    /** Resumo antes de confirmar: calcula o plano sem gravar nada. */
    @Transactional(readOnly = true)
    public PreviewResponse preview(UUID sessionId, List<Integer> washDays) {
        List<Product> shelf = products.findBySessionIdOrderByCreatedAtAscIdAsc(sessionId);
        RoutinePlanner.Plan plan = planner.plan(today(), RoutinePlanner.DEFAULT_WEEKS, toDays(washDays), refs(shelf));
        Map<UUID, Product> byId = index(shelf);

        List<PreviewSession> preview = plan.sessions().stream()
                .map(s -> new PreviewSession(s.date(), s.category(), label(s.category()),
                        s.productId() == null ? null : byId.get(s.productId()).getName(), s.reason()))
                .toList();

        return new PreviewResponse(
                plan.startDate(),
                plan.startDate().plusWeeks(plan.weeks()).minusDays(1),
                sortedIso(toDays(washDays)),
                preview.size(),
                count(plan, Category.HYDRATION),
                count(plan, Category.NUTRITION),
                count(plan, Category.RECONSTRUCTION),
                plan.sessions().stream().filter(s -> s.category() == null).count(),
                preview,
                plan.warnings(),
                plan.rules());
    }

    /** Grava (ou refaz) o plano de 4 semanas a partir da segunda-feira desta semana. */
    @Transactional
    public RoutineResponse generate(UUID sessionId, List<Integer> washDays) {
        List<Product> shelf = products.findBySessionIdOrderByCreatedAtAscIdAsc(sessionId);
        if (shelf.isEmpty()) {
            throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "NO_PRODUCTS",
                    "Cadastre pelo menos um produto antes de gerar o cronograma.");
        }
        Set<DayOfWeek> days = toDays(washDays);
        RoutinePlanner.Plan plan = planner.plan(today(), RoutinePlanner.DEFAULT_WEEKS, days, refs(shelf));

        RoutinePlan entity = plans.findBySessionId(sessionId)
                .orElseGet(() -> new RoutinePlan(UUID.randomUUID(), sessionId, clock.instant()));
        entity.reschedule(plan.startDate(), plan.weeks(), days, clock.instant());
        entity = plans.save(entity);

        sessions.deleteByPlanId(entity.getId());
        List<RoutineSession> rows = new ArrayList<>();
        for (RoutinePlanner.PlannedSession planned : plan.sessions()) {
            rows.add(new RoutineSession(UUID.randomUUID(), entity.getId(), planned.date(), planned.category(),
                    planned.productId(), planned.reason()));
        }
        sessions.saveAll(rows);
        return toResponse(entity, rows, shelf);
    }

    @Transactional(readOnly = true)
    public RoutineResponse current(UUID sessionId) {
        RoutinePlan plan = requirePlan(sessionId);
        List<Product> shelf = products.findBySessionIdOrderByCreatedAtAscIdAsc(sessionId);
        return toResponse(plan, sessions.findByPlanIdOrderByDateAsc(plan.getId()), shelf);
    }

    @Transactional(readOnly = true)
    public TodayResponse today(UUID sessionId, LocalDate date) {
        LocalDate day = date == null ? today() : date;
        RoutinePlan plan = requirePlan(sessionId);
        Map<UUID, Product> byId = index(products.findBySessionIdOrderByCreatedAtAscIdAsc(sessionId));
        List<RoutineSession> rows = sessions.findByPlanIdOrderByDateAsc(plan.getId());

        SessionResponse current = rows.stream().filter(s -> s.getDate().equals(day)).findFirst()
                .map(s -> toSession(s, byId)).orElse(null);
        SessionResponse next = rows.stream().filter(s -> s.getDate().isAfter(day)).findFirst()
                .map(s -> toSession(s, byId)).orElse(null);
        return new TodayResponse(day, current != null, current, next);
    }

    /** Ajuste manual de um dia. Se vier produto, a etapa passa a ser a do produto. */
    @Transactional
    public SessionResponse edit(UUID sessionId, UUID routineSessionId, Category category, UUID productId) {
        RoutinePlan plan = requirePlan(sessionId);
        RoutineSession row = sessions.findByIdAndPlanId(routineSessionId, plan.getId())
                .orElseThrow(() -> ApiException.notFound("SESSION_NOT_FOUND", "Dia não encontrado no cronograma."));

        Category finalCategory = category;
        if (productId != null) {
            Product product = products.findByIdAndSessionId(productId, sessionId)
                    .orElseThrow(() -> ApiException.notFound("PRODUCT_NOT_FOUND", "Produto não encontrado."));
            if (category != null && category != product.getCategory()) {
                throw ApiException.badRequest("CATEGORY_MISMATCH",
                        "Esse produto está cadastrado como " + product.getCategory().label().toLowerCase() + ".");
            }
            finalCategory = product.getCategory();
        }
        row.editManually(finalCategory, productId);
        return toSession(row, index(products.findBySessionIdOrderByCreatedAtAscIdAsc(sessionId)));
    }

    @Transactional
    public SessionResponse complete(UUID sessionId, UUID routineSessionId, boolean completed) {
        RoutinePlan plan = requirePlan(sessionId);
        RoutineSession row = sessions.findByIdAndPlanId(routineSessionId, plan.getId())
                .orElseThrow(() -> ApiException.notFound("SESSION_NOT_FOUND", "Dia não encontrado no cronograma."));
        row.setCompleted(completed, clock.instant());
        return toSession(row, index(products.findBySessionIdOrderByCreatedAtAscIdAsc(sessionId)));
    }

    private RoutineResponse toResponse(RoutinePlan plan, List<RoutineSession> rows, List<Product> shelf) {
        Map<UUID, Product> byId = index(shelf);
        List<SessionResponse> sessionResponses = rows.stream().map(s -> toSession(s, byId)).toList();

        List<String> warnings = new ArrayList<>(
                planner.plan(plan.getStartDate(), plan.getWeeks(), plan.washDaysOfWeek(), refs(shelf)).warnings());
        if (sessionResponses.stream().anyMatch(SessionResponse::productMissing)) {
            warnings.add("Algum produto do plano foi excluído. Escolha outro no dia ou gere o cronograma de novo.");
        }

        return new RoutineResponse(
                plan.getId(),
                plan.getStartDate(),
                plan.getStartDate().plusWeeks(plan.getWeeks()).minusDays(1),
                plan.getWeeks(),
                sortedIso(plan.washDaysOfWeek()),
                sessionResponses,
                warnings,
                RoutinePlanner.RULES);
    }

    private static SessionResponse toSession(RoutineSession row, Map<UUID, Product> byId) {
        Product product = row.getProductId() == null ? null : byId.get(row.getProductId());
        return new SessionResponse(
                row.getId(),
                row.getDate(),
                row.getCategory(),
                label(row.getCategory()),
                row.getReason(),
                row.isManual(),
                row.getCompletedAt() != null,
                product == null ? null : ProductResponse.from(product),
                row.getCategory() != null && product == null);
    }

    private RoutinePlan requirePlan(UUID sessionId) {
        return plans.findBySessionId(sessionId)
                .orElseThrow(() -> ApiException.notFound("NO_PLAN", "Você ainda não gerou seu cronograma."));
    }

    private LocalDate today() {
        return LocalDate.now(clock);
    }

    private static Set<DayOfWeek> toDays(List<Integer> washDays) {
        if (washDays == null || washDays.isEmpty()) {
            throw ApiException.badRequest("NO_WASH_DAYS", "Escolha pelo menos um dia de lavagem.");
        }
        Set<DayOfWeek> days = EnumSet.noneOf(DayOfWeek.class);
        for (Integer value : washDays) {
            if (value == null || value < 1 || value > 7) {
                throw ApiException.badRequest("INVALID_WASH_DAY", "Dia da semana inválido.");
            }
            days.add(DayOfWeek.of(value));
        }
        return days;
    }

    private static List<Integer> sortedIso(Set<DayOfWeek> days) {
        return days.stream().map(DayOfWeek::getValue).sorted().toList();
    }

    private static List<RoutinePlanner.ProductRef> refs(List<Product> shelf) {
        return shelf.stream().map(p -> new RoutinePlanner.ProductRef(p.getId(), p.getCategory())).toList();
    }

    private static Map<UUID, Product> index(List<Product> shelf) {
        return shelf.stream().collect(Collectors.toMap(Product::getId, Function.identity()));
    }

    private static long count(RoutinePlanner.Plan plan, Category category) {
        return plan.sessions().stream().filter(s -> s.category() == category).count();
    }

    private static String label(Category category) {
        return category == null ? "Só lavagem" : category.label();
    }
}

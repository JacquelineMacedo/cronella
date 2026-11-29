package dev.jacquetech.cronella.routine;

import dev.jacquetech.cronella.product.Category;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.SortedSet;
import java.util.TreeSet;
import java.util.UUID;
import org.springframework.stereotype.Component;

/**
 * Monta o cronograma de forma determinística e explicável: as mesmas entradas geram sempre o
 * mesmo plano. Não há diagnóstico, nem aleatoriedade, nem inferência a partir de fotos.
 *
 * <p>Regras (também devolvidas para a interface mostrar):
 * <ol>
 *   <li>Só entram categorias que têm pelo menos um produto cadastrado.</li>
 *   <li>Hidratação e nutrição se alternam nos dias de lavagem, começando pela hidratação.</li>
 *   <li>Reconstrução é conservadora: no máximo 1 vez a cada 2 semanas (na última lavagem das
 *       semanas pares) e só quando há 2 ou mais lavagens por semana.</li>
 *   <li>Com vários produtos da mesma categoria, eles se revezam por ordem de cadastro.</li>
 *   <li>Dia sem categoria compatível vira "só lavagem".</li>
 * </ol>
 */
@Component
public class RoutinePlanner {

    public static final int DEFAULT_WEEKS = 4;

    public record ProductRef(UUID id, Category category) {
    }

    public record PlannedSession(LocalDate date, Category category, UUID productId, String reason) {
    }

    public record Plan(LocalDate startDate, int weeks, List<PlannedSession> sessions, List<String> warnings,
                       List<String> rules) {
    }

    static final String REASON_ALTERNATION = "Alternância entre hidratação e nutrição";
    static final String REASON_SINGLE = "Única etapa de hidratação/nutrição cadastrada na prateleira";
    static final String REASON_RECONSTRUCTION = "Reconstrução quinzenal: no máximo 1 vez a cada 2 semanas";
    static final String REASON_WASH_ONLY = "Só lavagem: cadastre uma máscara de hidratação ou nutrição";

    public static final List<String> RULES = List.of(
            "Só entram etapas que têm produto na sua prateleira.",
            "Hidratação e nutrição se alternam, começando pela hidratação.",
            "Reconstrução entra no máximo 1 vez a cada 2 semanas, e só com 2 ou mais lavagens por semana.",
            "Produtos da mesma etapa se revezam pela ordem de cadastro.",
            "Você pode trocar o produto ou a etapa de qualquer dia manualmente.");

    /** Segunda-feira da semana que contém {@code date}: o plano sempre começa numa segunda. */
    public static LocalDate weekStart(LocalDate date) {
        return date.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    }

    public Plan plan(LocalDate anyDayOfFirstWeek, int weeks, Set<DayOfWeek> washDays, List<ProductRef> products) {
        if (washDays == null || washDays.isEmpty()) {
            throw new IllegalArgumentException("Escolha pelo menos um dia de lavagem.");
        }
        if (weeks < 1 || weeks > 8) {
            throw new IllegalArgumentException("O plano deve ter entre 1 e 8 semanas.");
        }

        LocalDate start = weekStart(anyDayOfFirstWeek);
        SortedSet<DayOfWeek> days = new TreeSet<>(washDays);

        Map<Category, List<UUID>> byCategory = new EnumMap<>(Category.class);
        for (ProductRef product : products) {
            byCategory.computeIfAbsent(product.category(), c -> new ArrayList<>()).add(product.id());
        }

        List<Category> alternating = new ArrayList<>();
        if (byCategory.containsKey(Category.HYDRATION)) {
            alternating.add(Category.HYDRATION);
        }
        if (byCategory.containsKey(Category.NUTRITION)) {
            alternating.add(Category.NUTRITION);
        }
        boolean hasReconstruction = byCategory.containsKey(Category.RECONSTRUCTION);
        boolean canReconstruct = hasReconstruction && days.size() >= 2;

        Map<Category, Integer> cursor = new EnumMap<>(Category.class);
        int alternationIndex = 0;
        List<PlannedSession> sessions = new ArrayList<>();

        for (int week = 0; week < weeks; week++) {
            LocalDate monday = start.plusWeeks(week);
            DayOfWeek lastWashDay = days.last();
            for (DayOfWeek day : days) {
                LocalDate date = monday.plusDays(day.getValue() - 1L);
                Category category;
                String reason;
                if (canReconstruct && week % 2 == 1 && day == lastWashDay) {
                    category = Category.RECONSTRUCTION;
                    reason = REASON_RECONSTRUCTION;
                } else if (!alternating.isEmpty()) {
                    category = alternating.get(alternationIndex % alternating.size());
                    alternationIndex++;
                    reason = alternating.size() == 2 ? REASON_ALTERNATION : REASON_SINGLE;
                } else {
                    category = null;
                    reason = REASON_WASH_ONLY;
                }

                UUID productId = null;
                if (category != null) {
                    List<UUID> options = byCategory.get(category);
                    int index = cursor.getOrDefault(category, 0);
                    productId = options.get(index % options.size());
                    cursor.put(category, index + 1);
                }
                sessions.add(new PlannedSession(date, category, productId, reason));
            }
        }

        return new Plan(start, weeks, List.copyOf(sessions), warnings(byCategory, days.size()), RULES);
    }

    private static List<String> warnings(Map<Category, List<UUID>> byCategory, int washesPerWeek) {
        List<String> warnings = new ArrayList<>();
        if (byCategory.isEmpty()) {
            warnings.add("Cadastre pelo menos um produto para montar o cronograma.");
            return warnings;
        }
        boolean hydration = byCategory.containsKey(Category.HYDRATION);
        boolean nutrition = byCategory.containsKey(Category.NUTRITION);
        if (!hydration && !nutrition) {
            warnings.add("Sem máscara de hidratação ou nutrição, os outros dias ficam como \"só lavagem\".");
        } else if (!hydration) {
            warnings.add("Sem produto de hidratação na prateleira: o plano usa só nutrição.");
        } else if (!nutrition) {
            warnings.add("Sem produto de nutrição na prateleira: o plano usa só hidratação.");
        }
        if (byCategory.containsKey(Category.RECONSTRUCTION) && washesPerWeek < 2) {
            warnings.add("Com 1 lavagem por semana, a reconstrução não entra automaticamente. "
                    + "Se quiser, adicione manualmente em um dia do calendário.");
        }
        return warnings;
    }
}

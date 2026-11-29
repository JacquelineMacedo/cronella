package dev.jacquetech.cronella.routine;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.jacquetech.cronella.product.Category;
import dev.jacquetech.cronella.routine.RoutinePlanner.PlannedSession;
import dev.jacquetech.cronella.routine.RoutinePlanner.ProductRef;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class RoutinePlannerTest {

    private static final LocalDate WEDNESDAY = LocalDate.of(2026, 12, 2);
    private static final Set<DayOfWeek> MON_WED_SAT =
            EnumSet.of(DayOfWeek.MONDAY, DayOfWeek.WEDNESDAY, DayOfWeek.SATURDAY);

    private final RoutinePlanner planner = new RoutinePlanner();

    private final ProductRef hydration = new ProductRef(UUID.fromString("00000000-0000-0000-0000-000000000001"), Category.HYDRATION);
    private final ProductRef nutrition = new ProductRef(UUID.fromString("00000000-0000-0000-0000-000000000002"), Category.NUTRITION);
    private final ProductRef reconstruction = new ProductRef(UUID.fromString("00000000-0000-0000-0000-000000000003"), Category.RECONSTRUCTION);

    @Test
    void comecaNaSegundaDaSemanaEGeraUmaSessaoPorDiaDeLavagem() {
        RoutinePlanner.Plan plan = planner.plan(WEDNESDAY, 4, MON_WED_SAT, List.of(hydration));

        assertThat(plan.startDate()).isEqualTo(LocalDate.of(2026, 11, 30));
        assertThat(plan.sessions()).hasSize(12);
        assertThat(plan.sessions()).extracting(PlannedSession::date).first().isEqualTo(LocalDate.of(2026, 11, 30));
        assertThat(plan.sessions()).extracting(s -> s.date().getDayOfWeek())
                .containsOnly(DayOfWeek.MONDAY, DayOfWeek.WEDNESDAY, DayOfWeek.SATURDAY);
    }

    @Test
    void soComHidratacaoTodosOsDiasSaoHidratacaoComOProdutoCadastrado() {
        RoutinePlanner.Plan plan = planner.plan(WEDNESDAY, 4, MON_WED_SAT, List.of(hydration));

        assertThat(plan.sessions()).allSatisfy(s -> {
            assertThat(s.category()).isEqualTo(Category.HYDRATION);
            assertThat(s.productId()).isEqualTo(hydration.id());
        });
        assertThat(plan.warnings()).anyMatch(w -> w.contains("só hidratação"));
    }

    @Test
    void alternaHidratacaoENutricaoComecandoPelaHidratacao() {
        RoutinePlanner.Plan plan = planner.plan(WEDNESDAY, 1, MON_WED_SAT, List.of(nutrition, hydration));

        assertThat(plan.sessions()).extracting(PlannedSession::category)
                .containsExactly(Category.HYDRATION, Category.NUTRITION, Category.HYDRATION);
    }

    @Test
    void reconstrucaoEntraNoMaximoUmaVezACadaDuasSemanas() {
        RoutinePlanner.Plan plan = planner.plan(WEDNESDAY, 4, MON_WED_SAT, List.of(hydration, nutrition, reconstruction));

        List<PlannedSession> recon = plan.sessions().stream()
                .filter(s -> s.category() == Category.RECONSTRUCTION).toList();
        assertThat(recon).hasSize(2);
        assertThat(recon).extracting(PlannedSession::date)
                .containsExactly(LocalDate.of(2026, 12, 12), LocalDate.of(2026, 12, 26));
        assertThat(recon).allSatisfy(s -> assertThat(s.date().getDayOfWeek()).isEqualTo(DayOfWeek.SATURDAY));
    }

    @Test
    void naoColocaReconstrucaoAutomaticaComUmaLavagemPorSemana() {
        RoutinePlanner.Plan plan = planner.plan(WEDNESDAY, 4, EnumSet.of(DayOfWeek.SATURDAY),
                List.of(hydration, reconstruction));

        assertThat(plan.sessions()).noneMatch(s -> s.category() == Category.RECONSTRUCTION);
        assertThat(plan.warnings()).anyMatch(w -> w.contains("1 lavagem por semana"));
    }

    @Test
    void semHidratacaoNemNutricaoOsOutrosDiasFicamSoLavagem() {
        RoutinePlanner.Plan plan = planner.plan(WEDNESDAY, 2, MON_WED_SAT, List.of(reconstruction));

        assertThat(plan.sessions()).extracting(PlannedSession::category)
                .containsExactly(null, null, null, null, null, Category.RECONSTRUCTION);
        assertThat(plan.sessions().get(0).reason()).isEqualTo(RoutinePlanner.REASON_WASH_ONLY);
    }

    @Test
    void produtosDaMesmaEtapaSeRevezamPelaOrdemDeCadastro() {
        ProductRef secondHydration = new ProductRef(UUID.fromString("00000000-0000-0000-0000-000000000004"), Category.HYDRATION);
        RoutinePlanner.Plan plan = planner.plan(WEDNESDAY, 1, MON_WED_SAT, List.of(hydration, secondHydration));

        assertThat(plan.sessions()).extracting(PlannedSession::productId)
                .containsExactly(hydration.id(), secondHydration.id(), hydration.id());
    }

    @Test
    void eDeterministicoParaAsMesmasEntradas() {
        List<ProductRef> shelf = List.of(hydration, nutrition, reconstruction);
        assertThat(planner.plan(WEDNESDAY, 4, MON_WED_SAT, shelf))
                .isEqualTo(planner.plan(WEDNESDAY, 4, MON_WED_SAT, shelf));
    }

    @Test
    void exigeAoMenosUmDiaDeLavagem() {
        assertThatThrownBy(() -> planner.plan(WEDNESDAY, 4, Set.of(), List.of(hydration)))
                .isInstanceOf(IllegalArgumentException.class);
    }
}

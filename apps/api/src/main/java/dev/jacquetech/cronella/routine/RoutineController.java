package dev.jacquetech.cronella.routine;

import dev.jacquetech.cronella.routine.RoutineDtos.CompletionRequest;
import dev.jacquetech.cronella.routine.RoutineDtos.PreviewResponse;
import dev.jacquetech.cronella.routine.RoutineDtos.RoutineResponse;
import dev.jacquetech.cronella.routine.RoutineDtos.SessionEditRequest;
import dev.jacquetech.cronella.routine.RoutineDtos.SessionResponse;
import dev.jacquetech.cronella.routine.RoutineDtos.TodayResponse;
import dev.jacquetech.cronella.routine.RoutineDtos.WashDaysRequest;
import dev.jacquetech.cronella.session.SessionFilter;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/routine")
@Tag(name = "Cronograma")
public class RoutineController {

    private final RoutineService service;

    public RoutineController(RoutineService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Cronograma atual (4 semanas)")
    public RoutineResponse current(@RequestAttribute(SessionFilter.ATTR) UUID sessionId) {
        return service.current(sessionId);
    }

    @PostMapping("/preview")
    @Operation(summary = "Resumo do cronograma para os dias escolhidos, sem gravar")
    public PreviewResponse preview(@RequestAttribute(SessionFilter.ATTR) UUID sessionId,
                                   @Valid @RequestBody WashDaysRequest request) {
        return service.preview(sessionId, request.washDays());
    }

    @PutMapping
    @Operation(summary = "Grava os dias de lavagem e (re)gera o cronograma")
    public RoutineResponse generate(@RequestAttribute(SessionFilter.ATTR) UUID sessionId,
                                    @Valid @RequestBody WashDaysRequest request) {
        return service.generate(sessionId, request.washDays());
    }

    @GetMapping("/today")
    @Operation(summary = "\"Hoje é dia de...\": o dia pedido (padrão: hoje) e o próximo ritual")
    public TodayResponse today(@RequestAttribute(SessionFilter.ATTR) UUID sessionId,
                               @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.today(sessionId, date);
    }

    @PatchMapping("/sessions/{id}")
    @Operation(summary = "Ajusta manualmente a etapa e/ou o produto de um dia")
    public SessionResponse edit(@RequestAttribute(SessionFilter.ATTR) UUID sessionId,
                                @PathVariable UUID id,
                                @RequestBody SessionEditRequest request) {
        return service.edit(sessionId, id, request.category(), request.productId());
    }

    @PutMapping("/sessions/{id}/completion")
    @Operation(summary = "Marca ou desmarca um dia como concluído")
    public SessionResponse complete(@RequestAttribute(SessionFilter.ATTR) UUID sessionId,
                                    @PathVariable UUID id,
                                    @Valid @RequestBody CompletionRequest request) {
        return service.complete(sessionId, id, request.completed());
    }
}

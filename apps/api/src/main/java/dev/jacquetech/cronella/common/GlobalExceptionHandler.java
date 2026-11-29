package dev.jacquetech.cronella.common;

import java.util.LinkedHashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.BindException;
import org.springframework.validation.FieldError;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(ApiException.class)
    ResponseEntity<ApiError> handleApi(ApiException ex) {
        return ResponseEntity.status(ex.status()).body(ApiError.of(ex.code(), ex.getMessage()));
    }

    /** Cobre @Valid em JSON (MethodArgumentNotValidException) e em multipart (@ModelAttribute). */
    @ExceptionHandler(BindException.class)
    ResponseEntity<ApiError> handleValidation(BindException ex) {
        Map<String, String> fields = new LinkedHashMap<>();
        for (FieldError error : ex.getFieldErrors()) {
            fields.putIfAbsent(error.getField(), messageFor(error));
        }
        return ResponseEntity.badRequest()
                .body(new ApiError("VALIDATION", "Confira os campos destacados.", fields));
    }

    @ExceptionHandler({HttpMessageNotReadableException.class,
            MethodArgumentTypeMismatchException.class,
            MissingServletRequestParameterException.class})
    ResponseEntity<ApiError> handleBadInput(Exception ex) {
        return ResponseEntity.badRequest().body(ApiError.of("BAD_REQUEST", "Requisição inválida."));
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    ResponseEntity<ApiError> handleTooLarge(MaxUploadSizeExceededException ex) {
        return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE)
                .body(ApiError.of("UPLOAD_TOO_LARGE", "A foto deve ter no máximo 5 MB."));
    }

    @ExceptionHandler(NoResourceFoundException.class)
    ResponseEntity<ApiError> handleNoResource(NoResourceFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiError.of("NOT_FOUND", "Não encontrado."));
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<ApiError> handleUnexpected(Exception ex) {
        if (ex instanceof ErrorResponse frameworkError && frameworkError.getStatusCode().is4xxClientError()) {
            // 405, 415, 406... vindos do próprio Spring: mantém o status correto.
            return ResponseEntity.status(frameworkError.getStatusCode())
                    .body(ApiError.of("BAD_REQUEST", "Requisição não suportada."));
        }
        log.error("Erro inesperado", ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(ApiError.of("INTERNAL", "Algo deu errado. Tente novamente."));
    }

    private static String messageFor(FieldError error) {
        if (error.isBindingFailure()) {
            return "Valor inválido.";
        }
        return error.getDefaultMessage() == null ? "Valor inválido." : error.getDefaultMessage();
    }
}

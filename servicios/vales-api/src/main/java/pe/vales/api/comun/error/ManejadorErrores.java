package pe.vales.api.comun.error;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.BindException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestControllerAdvice
public class ManejadorErrores {
    private static final Logger log = LoggerFactory.getLogger(ManejadorErrores.class);

    @ExceptionHandler(NoEncontradoException.class)
    public ResponseEntity<ErrorRespuesta> noEncontrado(NoEncontradoException e) {
        return respuesta(HttpStatus.NOT_FOUND, "No encontrado", e.getMessage());
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErrorRespuesta> tipoInvalido(MethodArgumentTypeMismatchException e) {
        return respuesta(HttpStatus.BAD_REQUEST, "Parámetro inválido", "Valor inválido para '" + e.getName() + "'");
    }

    /** Errores al enlazar query params a un record de filtro (p. ej. estado=abc o desde=fecha-mala). */
    @ExceptionHandler(BindException.class)
    public ResponseEntity<ErrorRespuesta> enlaceInvalido(BindException e) {
        String campo = e.getFieldError() != null ? e.getFieldError().getField() : e.getObjectName();
        return respuesta(HttpStatus.BAD_REQUEST, "Parámetro inválido", "Valor inválido para '" + campo + "'");
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorRespuesta> otro(Exception e) {
        log.error("Error no controlado", e);
        return respuesta(HttpStatus.INTERNAL_SERVER_ERROR, "Error interno", "Error al procesar la consulta");
    }

    private static ResponseEntity<ErrorRespuesta> respuesta(HttpStatus s, String error, String mensaje) {
        return ResponseEntity.status(s).body(new ErrorRespuesta(s.value(), error, mensaje));
    }
}

package com.vales.emision;

import java.util.Map;
import java.util.List;
import org.springframework.dao.DataAccessException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class EmisionController {
    private final ServicioEmision servicio;
    private final RepositorioVales repositorio;

    public EmisionController(ServicioEmision servicio, RepositorioVales repositorio) { this.servicio = servicio; this.repositorio = repositorio; }

    @GetMapping("/api/vales")
    public List<RepositorioVales.Vale> listar() { return repositorio.listar(); }

    @PutMapping("/api/vales/{codigo}")
    public ResponseEntity<Void> actualizar(@PathVariable String codigo, @RequestBody SolicitudEmision solicitud) {
        return servicio.actualizar(codigo, solicitud) ? ResponseEntity.noContent().build() : ResponseEntity.notFound().build();
    }

    @PostMapping("/api/vales")
    public ResponseEntity<ServicioEmision.ValeEmitido> emitir(@RequestBody SolicitudEmision solicitud) {
        return ResponseEntity.status(HttpStatus.CREATED).body(servicio.emitir(solicitud));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    ResponseEntity<Map<String, String>> solicitudInvalida(IllegalArgumentException error) {
        return ResponseEntity.badRequest().body(Map.of("mensaje", error.getMessage()));
    }

    @ExceptionHandler(IllegalStateException.class)
    ResponseEntity<Map<String, String>> limite(IllegalStateException error) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("mensaje", error.getMessage()));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<Map<String, String>> integridad() {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("mensaje", "No se pudo registrar el vale. Comprueba que las referencias existan e inténtalo de nuevo."));
    }

    @ExceptionHandler(DataAccessException.class)
    ResponseEntity<Map<String, String>> baseNoDisponible() {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of("mensaje", "No se pudo acceder a la información. Inténtalo de nuevo."));
    }
}

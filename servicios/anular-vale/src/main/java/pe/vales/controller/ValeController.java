package pe.vales.controller;

import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import pe.vales.dto.Requests.Anular;
import pe.vales.service.ValeService;

@RestController
@RequestMapping("/api/vales")
public class ValeController {

    private final ValeService service;

    public ValeController(ValeService service) {
        this.service = service;
    }

    /** Ver vales: lista (filtros opcionales: estado, suministro, limit) */
    @GetMapping
    public List<Map<String, Object>> listar(
            @RequestParam(required = false) Integer estado,
            @RequestParam(required = false) String suministro,
            @RequestParam(defaultValue = "50") int limit) {
        return service.listar(estado, suministro, limit);
    }

    /** Consultar un vale por su número */
    @GetMapping("/{codigo}")
    public Map<String, Object> obtener(@PathVariable String codigo) {
        return service.obtener(codigo.trim());
    }

    /** Anular vale: motivo + fecha de anulación + estado 4 (ANULADO) */
    @PatchMapping("/{codigo}/anular")
    public Map<String, Object> anular(@PathVariable String codigo, @Valid @RequestBody Anular body) {
        return Map.of("mensaje", "Vale anulado correctamente", "vale", service.anular(codigo.trim(), body));
    }
}

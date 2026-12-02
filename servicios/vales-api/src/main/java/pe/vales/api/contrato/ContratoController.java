package pe.vales.api.contrato;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/contratos")
public class ContratoController {
    private final ContratoService service;

    public ContratoController(ContratoService service) { this.service = service; }

    @GetMapping
    public List<ContratoDto> listar() { return service.listar(); }

    @GetMapping("/{codigo}")
    public ContratoDto obtener(@PathVariable String codigo) { return service.obtener(codigo); }
}

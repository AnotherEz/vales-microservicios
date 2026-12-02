package pe.vales.api.trabajador;

import static pe.vales.api.comun.Textos.normalizar;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import pe.vales.api.comun.Pagina;
import pe.vales.api.comun.PaginaSolicitud;
import pe.vales.api.vale.ValeDto;

@RestController
@RequestMapping("/api/trabajadores")
public class TrabajadorController {
    private final TrabajadorService service;

    public TrabajadorController(TrabajadorService service) { this.service = service; }

    @GetMapping
    public List<TrabajadorDto> buscar(@RequestParam(required = false) String q) { return service.buscar(normalizar(q)); }

    @GetMapping("/{dni}/vales")
    public Pagina<ValeDto> vales(@PathVariable String dni,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return service.vales(dni, PaginaSolicitud.de(page, size, "fechaEmision", "desc"));
    }
}

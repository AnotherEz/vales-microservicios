package pe.vales.api.vale;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import pe.vales.api.comun.Pagina;
import pe.vales.api.comun.PaginaSolicitud;

@RestController
@RequestMapping("/api/vales")
public class ValeController {
    private final ValeService service;

    public ValeController(ValeService service) { this.service = service; }

    /** Los filtros (estado, zonal, ..., desde, hasta, q) se enlazan desde los query params a {@link FiltroVale}. */
    @GetMapping
    public Pagina<ValeDto> buscar(FiltroVale filtro,
            @RequestParam(defaultValue = "fechaEmision") String sort, @RequestParam(defaultValue = "desc") String dir,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return service.buscar(filtro, PaginaSolicitud.de(page, size, sort, dir));
    }

    @GetMapping("/resumen")
    public List<ResumenEstadoDto> resumen(FiltroResumen filtro) { return service.resumen(filtro); }

    @GetMapping("/{codigo}")
    public ValeDto obtener(@PathVariable String codigo) { return service.obtener(codigo); }
}

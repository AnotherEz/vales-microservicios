package pe.vales.api.catalogo;

import static pe.vales.api.comun.Textos.normalizar;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import pe.vales.api.catalogo.CatalogoDtos.*;

/** Catálogos de solo lectura; sin lógica de negocio, por eso consulta el repositorio directamente. */
@RestController
@RequestMapping("/api/catalogos")
public class CatalogoController {
    private final CatalogoRepository repo;

    public CatalogoController(CatalogoRepository repo) { this.repo = repo; }

    @GetMapping("/zonales")
    public List<Zonal> zonales() { return repo.zonales(); }

    @GetMapping("/localidades")
    public List<Localidad> localidades(@RequestParam(required = false) String zonal) { return repo.localidades(normalizar(zonal)); }

    @GetMapping("/proveedores")
    public List<Proveedor> proveedores() { return repo.proveedores(); }

    @GetMapping("/centros-costo")
    public List<CentroCosto> centrosCosto() { return repo.centrosCosto(); }

    @GetMapping("/unidades")
    public List<Unidad> unidades() { return repo.unidades(); }

    @GetMapping("/estados")
    public List<Estado> estados() { return repo.estados(); }

    @GetMapping("/unidades-organizativas")
    public List<UnidadOrganizativa> unidadesOrganizativas() { return repo.unidadesOrganizativas(); }
}

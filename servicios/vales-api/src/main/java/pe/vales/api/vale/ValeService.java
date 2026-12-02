package pe.vales.api.vale;

import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.vales.api.comun.Pagina;
import pe.vales.api.comun.PaginaSolicitud;
import pe.vales.api.comun.error.NoEncontradoException;

@Service
@Transactional(readOnly = true)
public class ValeService {
    private final ValeRepository repo;

    public ValeService(ValeRepository repo) { this.repo = repo; }

    public Pagina<ValeDto> buscar(FiltroVale filtro, PaginaSolicitud pag) {
        long total = repo.contar(filtro);
        return Pagina.de(repo.buscar(filtro, pag), pag, total);
    }

    public ValeDto obtener(String codigo) {
        return repo.porCodigo(codigo).orElseThrow(() -> new NoEncontradoException("Vale", codigo));
    }

    public List<ResumenEstadoDto> resumen(FiltroResumen filtro) { return repo.resumen(filtro); }
}

package pe.vales.api.trabajador;

import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.vales.api.comun.Pagina;
import pe.vales.api.comun.PaginaSolicitud;
import pe.vales.api.comun.error.NoEncontradoException;
import pe.vales.api.vale.FiltroVale;
import pe.vales.api.vale.ValeDto;
import pe.vales.api.vale.ValeService;

@Service
@Transactional(readOnly = true)
public class TrabajadorService {
    private final TrabajadorRepository repo;
    private final ValeService vales;

    public TrabajadorService(TrabajadorRepository repo, ValeService vales) {
        this.repo = repo;
        this.vales = vales;
    }

    public List<TrabajadorDto> buscar(String texto) { return repo.buscar(texto); }

    public Pagina<ValeDto> vales(String dni, PaginaSolicitud pag) {
        if (!repo.existe(dni)) throw new NoEncontradoException("Trabajador", dni);
        return vales.buscar(FiltroVale.porTrabajador(dni), pag);
    }
}

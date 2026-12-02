package pe.vales.api.contrato;

import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.vales.api.comun.error.NoEncontradoException;

@Service
@Transactional(readOnly = true)
public class ContratoService {
    private final ContratoRepository repo;

    public ContratoService(ContratoRepository repo) { this.repo = repo; }

    public List<ContratoDto> listar() { return repo.listar(); }

    public ContratoDto obtener(String codigo) {
        return repo.porCodigo(codigo).orElseThrow(() -> new NoEncontradoException("Contrato", codigo));
    }
}

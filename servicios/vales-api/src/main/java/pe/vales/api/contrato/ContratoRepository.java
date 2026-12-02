package pe.vales.api.contrato;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.jdbc.core.DataClassRowMapper;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class ContratoRepository {

    /** Estado de vale que no cuenta para el consumo del contrato. */
    private static final int ESTADO_ANULADO = 4;
    private static final String SELECT = """
        SELECT c.cod_contrato, c.ruc, p.razon_social AS proveedor, c.monto_total,
               c.fecha_inicio, c.fecha_fin, c.observacion, c.estado,
               (SELECT COALESCE(SUM(v.importe),0) FROM vales v
                 WHERE v.nrocontrato = c.cod_contrato AND v.estado_vale <> :anulado) AS importe_consumido
        FROM contrato_vale c LEFT JOIN proveedor p ON p.cod_proveedor = c.ruc
        """;
    private static final RowMapper<ContratoDto> MAPPER = new DataClassRowMapper<>(ContratoDto.class);

    private final NamedParameterJdbcTemplate jdbc;

    public ContratoRepository(NamedParameterJdbcTemplate jdbc) { this.jdbc = jdbc; }

    public List<ContratoDto> listar() {
        return jdbc.query(SELECT + " ORDER BY c.cod_contrato", Map.of("anulado", ESTADO_ANULADO), MAPPER);
    }

    public Optional<ContratoDto> porCodigo(String codigo) {
        return jdbc.query(SELECT + " WHERE c.cod_contrato = :c", Map.of("anulado", ESTADO_ANULADO, "c", codigo), MAPPER)
            .stream().findFirst();
    }
}

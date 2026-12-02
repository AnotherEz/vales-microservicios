package pe.vales.api.trabajador;

import static pe.vales.api.comun.Textos.patronContiene;

import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.DataClassRowMapper;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class TrabajadorRepository {

    private static final int LIMITE_BUSQUEDA = 200;
    private static final String SELECT = """
        SELECT t.dni, TRIM(CONCAT_WS(' ', p.nombre, p.ap_paterno, p.ap_materno)) AS nombre_completo, t.cod_estado AS activo,
               t.centro_costo AS cod_centro_costo, cc.descripcion AS centro_costo,
               t.cod_uni_organizativa AS cod_unidad_organizativa, uo.unidad_organizativa
        FROM trabajador t JOIN persona p ON p.codigo_persona = t.codigo_persona
        LEFT JOIN centro_costo cc ON cc.cod_centro_costo = t.centro_costo
        LEFT JOIN unidad_organizativa uo ON uo.cod_uni_organizativa = t.cod_uni_organizativa
        """;
    private static final RowMapper<TrabajadorDto> MAPPER = new DataClassRowMapper<>(TrabajadorDto.class);

    private final NamedParameterJdbcTemplate jdbc;

    public TrabajadorRepository(NamedParameterJdbcTemplate jdbc) { this.jdbc = jdbc; }

    /** Busca por DNI o nombre (contiene); sin texto devuelve los primeros {@value #LIMITE_BUSQUEDA}. */
    public List<TrabajadorDto> buscar(String texto) {
        var p = new MapSqlParameterSource("q", patronContiene(texto)).addValue("lim", LIMITE_BUSQUEDA);
        return jdbc.query(SELECT + """
             WHERE (CAST(:q AS VARCHAR) IS NULL OR t.dni ILIKE :q
                    OR CONCAT_WS(' ', p.nombre, p.ap_paterno, p.ap_materno) ILIKE :q)
             ORDER BY nombre_completo LIMIT :lim""", p, MAPPER);
    }

    public boolean existe(String dni) {
        return Boolean.TRUE.equals(jdbc.queryForObject(
            "SELECT EXISTS (SELECT 1 FROM trabajador WHERE dni = :d)", Map.of("d", dni), Boolean.class));
    }
}

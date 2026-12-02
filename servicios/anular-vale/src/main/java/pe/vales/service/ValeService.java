package pe.vales.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.vales.dto.Requests.Anular;
import pe.vales.exception.ApiException;

@Service
public class ValeService {

    private static final String SELECT = """
            SELECT v.*, e.descripcion AS estado_descripcion,
                   p.razon_social, z.nom_zona, l.nom_localidad
              FROM logis_vales v
              JOIN estado_vale e ON e.codigo = v.estado_vale
              JOIN proveedor p   ON p.cod_proveedor = v.cod_proveedor
              JOIN zonal z       ON z.id_zona = v.cod_zonal
              JOIN localidad l   ON l.id_localidad = v.cod_localidad
            """;

    private final JdbcTemplate jdbc;

    public ValeService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    // ---------- Ver vales ----------

    public List<Map<String, Object>> listar(Integer estado, String suministro, int limit) {
        StringBuilder sql = new StringBuilder(SELECT).append(" WHERE 1=1");
        List<Object> args = new ArrayList<>();
        if (estado != null) {
            sql.append(" AND v.estado_vale = ?");
            args.add(estado);
        }
        if (suministro != null && !suministro.isBlank()) {
            sql.append(" AND v.id_suministro = ?");
            args.add(suministro);
        }
        sql.append(" ORDER BY v.fecha_emision DESC LIMIT ?");
        args.add(Math.min(Math.max(limit, 1), 200));
        return jdbc.queryForList(sql.toString(), args.toArray());
    }

    public Map<String, Object> obtener(String codigo) {
        List<Map<String, Object>> r = jdbc.queryForList(SELECT + " WHERE v.codigo_vale = ?", codigo);
        if (r.isEmpty()) throw new ApiException(HttpStatus.NOT_FOUND, "No existe el vale " + codigo);
        return r.get(0);
    }

    // ---------- Anular vale (0|1 -> 4) ----------

    @Transactional
    public Map<String, Object> anular(String codigo, Anular a) {
        List<Map<String, Object>> r = jdbc.queryForList(
                "SELECT estado_vale FROM logis_vales WHERE codigo_vale = ? FOR UPDATE", codigo);
        if (r.isEmpty()) throw new ApiException(HttpStatus.NOT_FOUND, "No existe el vale " + codigo);
        int estado = ((Number) r.get(0).get("estado_vale")).intValue();
        if (estado == 4) throw new ApiException(HttpStatus.CONFLICT, "El vale ya está anulado");
        if (estado >= 2) throw new ApiException(HttpStatus.CONFLICT, "No se puede anular un vale que ya fue usado");

        jdbc.update("""
                UPDATE logis_vales
                   SET estado_vale = 4, estado = FALSE,
                       observacion_anulacion = ?, fecha_anulacion = NOW()
                 WHERE codigo_vale = ?
                """, a.motivo().trim(), codigo);
        return obtener(codigo);
    }
}

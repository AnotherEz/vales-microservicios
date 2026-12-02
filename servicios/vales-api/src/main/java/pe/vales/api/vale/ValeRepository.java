package pe.vales.api.vale;

import static pe.vales.api.comun.Textos.patronContiene;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.jdbc.core.DataClassRowMapper;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import pe.vales.api.comun.CondicionesSql;
import pe.vales.api.comun.PaginaSolicitud;

/** Consultas de solo lectura sobre vales. Los alias de columna coinciden con los campos de los DTO. */
@Repository
public class ValeRepository {

    private static final String SELECT = """
        SELECT v.codigo_vale, v.cod_zonal, z.nom_zona AS zonal, v.cod_localidad, TRIM(l.nom_localidad) AS localidad,
               v.cod_proveedor, p.razon_social AS proveedor, v.nrocontrato AS nro_contrato,
               v.cod_trabajador AS dni_trabajador, TRIM(CONCAT_WS(' ', pe.nombre, pe.ap_paterno, pe.ap_materno)) AS trabajador,
               v.fecha_emision, v.id_suministro, v.cantidad_emitida, v.precio_contrato,
               v.cod_centrocosto AS cod_centro_costo, cc.descripcion AS centro_costo,
               v.codigo_unidad_movil, um.descripcion AS unidad, um.placa,
               v.estado_vale, ev.descripcion AS estado_descripcion, v.observacion, v.fecha_consumo, v.cantidad_consumida,
               v.precio_real, v.importe, v.ticket, v.usuario, v.codigo_factura, v.observacion_anulacion,
               v.fecha_autorizacion, v.fecha_anulacion, v.estado_comprobante
        FROM vales v
        LEFT JOIN zonal z ON z.id_zona = v.cod_zonal
        LEFT JOIN localidad l ON l.id_localidad = v.cod_localidad
        LEFT JOIN proveedor p ON p.cod_proveedor = v.cod_proveedor
        LEFT JOIN trabajador t ON t.dni = v.cod_trabajador
        LEFT JOIN persona pe ON pe.codigo_persona = t.codigo_persona
        LEFT JOIN centro_costo cc ON cc.cod_centro_costo = v.cod_centrocosto
        LEFT JOIN unidad_maquinaria um ON um.codigo = v.codigo_unidad_movil
        LEFT JOIN estado_vale ev ON ev.codigo = v.estado_vale
        """;
    private static final String FROM_COUNT = """
        FROM vales v LEFT JOIN trabajador t ON t.dni = v.cod_trabajador
        LEFT JOIN persona pe ON pe.codigo_persona = t.codigo_persona
        """;
    private static final String RESUMEN = """
        SELECT e.codigo AS estado_vale, e.descripcion AS estado_descripcion, COUNT(v.codigo_vale) AS cantidad,
               COALESCE(SUM(v.importe),0) AS importe_total, COALESCE(SUM(v.cantidad_emitida),0) AS cantidad_emitida,
               COALESCE(SUM(v.cantidad_consumida),0) AS cantidad_consumida
        FROM estado_vale e LEFT JOIN vales v ON v.estado_vale = e.codigo
        """;
    private static final String BUSQUEDA_LIBRE = """
        (v.codigo_vale ILIKE :q OR v.ticket ILIKE :q OR v.id_suministro ILIKE :q OR v.cod_trabajador ILIKE :q
         OR CONCAT_WS(' ', pe.nombre, pe.ap_paterno, pe.ap_materno) ILIKE :q)""";

    /** Columnas por las que se permite ordenar (lista blanca). */
    private static final Map<String, String> ORDEN = Map.of(
        "fechaEmision", "v.fecha_emision", "importe", "v.importe", "codigoVale", "v.codigo_vale");
    private static final String ORDEN_POR_DEFECTO = "v.fecha_emision";

    private static final RowMapper<ValeDto> VALE = new DataClassRowMapper<>(ValeDto.class);
    private static final RowMapper<ResumenEstadoDto> RESUMEN_ESTADO = new DataClassRowMapper<>(ResumenEstadoDto.class);

    private final NamedParameterJdbcTemplate jdbc;

    public ValeRepository(NamedParameterJdbcTemplate jdbc) { this.jdbc = jdbc; }

    public long contar(FiltroVale f) {
        CondicionesSql c = condiciones(f);
        Long total = jdbc.queryForObject("SELECT COUNT(*) " + FROM_COUNT + c.unir("WHERE"), c.parametros(), Long.class);
        return total == null ? 0 : total;
    }

    public List<ValeDto> buscar(FiltroVale f, PaginaSolicitud pag) {
        CondicionesSql c = condiciones(f);
        String orden = ORDEN.getOrDefault(pag.sort(), ORDEN_POR_DEFECTO) + (pag.ascendente() ? " ASC" : " DESC");
        c.parametros().addValue("lim", pag.size()).addValue("off", pag.offset());
        return jdbc.query(SELECT + c.unir("WHERE") + " ORDER BY " + orden + ", v.codigo_vale LIMIT :lim OFFSET :off",
            c.parametros(), VALE);
    }

    public Optional<ValeDto> porCodigo(String codigo) {
        return jdbc.query(SELECT + " WHERE v.codigo_vale = :c", Map.of("c", codigo), VALE).stream().findFirst();
    }

    /** Resumen por estado; los filtros van en el JOIN para que aparezcan también los estados sin vales. */
    public List<ResumenEstadoDto> resumen(FiltroResumen f) {
        CondicionesSql c = new CondicionesSql()
            .si(inicioDe(f.desde()), "v.fecha_emision >= :desde", "desde")
            .si(finDe(f.hasta()), "v.fecha_emision < :hasta", "hasta")
            .si(f.zonal(), "v.cod_zonal = :zonal", "zonal")
            .si(f.proveedor(), "v.cod_proveedor = :prov", "prov");
        return jdbc.query(RESUMEN + c.unir("AND") + " GROUP BY e.codigo, e.descripcion ORDER BY e.codigo",
            c.parametros(), RESUMEN_ESTADO);
    }

    private static CondicionesSql condiciones(FiltroVale f) {
        return new CondicionesSql()
            .si(f.estado(), "v.estado_vale = :estado", "estado")
            .si(f.zonal(), "v.cod_zonal = :zonal", "zonal")
            .si(f.localidad(), "v.cod_localidad = :localidad", "localidad")
            .si(f.proveedor(), "v.cod_proveedor = :proveedor", "proveedor")
            .si(f.contrato(), "v.nrocontrato = :contrato", "contrato")
            .si(f.trabajador(), "v.cod_trabajador = :trabajador", "trabajador")
            .si(f.centroCosto(), "v.cod_centrocosto = :cc", "cc")
            .si(f.unidad(), "v.codigo_unidad_movil = :unidad", "unidad")
            .si(f.ticket(), "v.ticket = :ticket", "ticket")
            .si(f.suministro(), "v.id_suministro = :sum", "sum")
            .si(inicioDe(f.desde()), "v.fecha_emision >= :desde", "desde")
            .si(finDe(f.hasta()), "v.fecha_emision < :hasta", "hasta")
            .si(patronContiene(f.q()), BUSQUEDA_LIBRE, "q");
    }

    private static LocalDateTime inicioDe(LocalDate d) { return d == null ? null : d.atStartOfDay(); }

    /** Límite exclusivo: el inicio del día siguiente, para incluir todo el día "hasta". */
    private static LocalDateTime finDe(LocalDate d) { return d == null ? null : d.plusDays(1).atStartOfDay(); }
}

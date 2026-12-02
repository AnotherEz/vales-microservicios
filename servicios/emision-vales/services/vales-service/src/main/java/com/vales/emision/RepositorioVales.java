package com.vales.emision;

import java.time.LocalDateTime;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class RepositorioVales {
    private final JdbcTemplate jdbc;

    public RepositorioVales(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    public LocalDateTime guardar(String codigo, SolicitudEmision vale) {
        return jdbc.queryForObject("""
            INSERT INTO logis_vales (codigo_vale, cod_zonal, cod_localidad, cod_proveedor, cod_trabajador,
                nrocontrato, id_suministro, cantidad_emitida, precio, cod_centrocosto, codigo_unidad, observacion, usuario)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING fecha_emision
            """, LocalDateTime.class, codigo, vale.codigoZonal(), vale.codigoLocalidad(), vale.codigoProveedor(),
            vale.codigoTrabajador(), vacioANulo(vale.contrato()), vacioANulo(vale.suministro()), vale.cantidad(),
            vale.precio(), vacioANulo(vale.centroCosto()), vale.unidad(), vacioANulo(vale.observacion()), vacioANulo(vale.usuario()));
    }

    public List<Vale> listar() {
        return jdbc.query("""
            SELECT v.codigo_vale, v.fecha_emision, v.cod_zonal, v.cod_localidad, v.cod_proveedor,
                   v.cod_trabajador, v.nrocontrato, v.id_suministro, v.cantidad_emitida, v.precio,
                   v.cod_centrocosto, v.codigo_unidad, v.observacion, v.usuario, v.estado_vale,
                   e.descripcion AS estado_descripcion, p.razon_social,
                   concat_ws(' ', pe.nombre, pe.ap_paterno, pe.ap_materno) AS trabajador
            FROM public.logis_vales v
            LEFT JOIN public.estado_vale e ON e.codigo = v.estado_vale
            LEFT JOIN public.proveedor p ON p.cod_proveedor = v.cod_proveedor
            LEFT JOIN public.trabajador t ON t.dni = v.cod_trabajador
            LEFT JOIN public.persona pe ON pe.codigo_persona = t.codigo_persona
            ORDER BY v.fecha_emision DESC, v.codigo_vale DESC
            """, (rs, n) -> new Vale(rs.getString("codigo_vale"), rs.getObject("fecha_emision", LocalDateTime.class),
            rs.getString("cod_zonal"), rs.getString("cod_localidad"), rs.getString("cod_proveedor"),
            rs.getString("cod_trabajador"), rs.getString("nrocontrato"), rs.getString("id_suministro"),
            rs.getBigDecimal("cantidad_emitida"), rs.getBigDecimal("precio"), rs.getString("cod_centrocosto"),
            rs.getObject("codigo_unidad", Integer.class), rs.getString("observacion"), rs.getString("usuario"),
            rs.getObject("estado_vale", Integer.class), rs.getString("estado_descripcion"),
            rs.getString("razon_social"), rs.getString("trabajador")));
    }

    public int actualizar(String codigo, SolicitudEmision vale) {
        return jdbc.update("""
            UPDATE public.logis_vales SET cod_zonal = ?, cod_localidad = ?, cod_proveedor = ?, cod_trabajador = ?,
              nrocontrato = ?, id_suministro = ?, cantidad_emitida = ?, precio = ?, cod_centrocosto = ?,
              codigo_unidad = ?, observacion = ?, usuario = ? WHERE codigo_vale = ?
            """, vale.codigoZonal(), vale.codigoLocalidad(), vale.codigoProveedor(), vale.codigoTrabajador(),
            vacioANulo(vale.contrato()), vacioANulo(vale.suministro()), vale.cantidad(), vale.precio(),
            vacioANulo(vale.centroCosto()), vale.unidad(), vacioANulo(vale.observacion()), vacioANulo(vale.usuario()), codigo);
    }

    public record Vale(String codigo, LocalDateTime fechaEmision, String codigoZonal, String codigoLocalidad,
                       String codigoProveedor, String codigoTrabajador, String contrato, String suministro,
                       BigDecimal cantidad, BigDecimal precio, String centroCosto, Integer unidad, String observacion,
                       String usuario, Integer estadoCodigo, String estadoDescripcion, String proveedor, String trabajador) {}

    private static String vacioANulo(String valor) {
        return valor == null || valor.isBlank() ? null : valor;
    }
}

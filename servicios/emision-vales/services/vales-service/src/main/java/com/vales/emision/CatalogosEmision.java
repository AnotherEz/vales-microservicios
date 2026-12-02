package com.vales.emision;

import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class CatalogosEmision {
    private final JdbcTemplate jdbc;

    public CatalogosEmision(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Catalogos consultar() {
        return new Catalogos(
            opciones("SELECT id_zona, nom_zona FROM zonal ORDER BY nom_zona"),
            jdbc.query("SELECT id_localidad, nom_localidad, id_zona FROM localidad ORDER BY nom_localidad",
                (rs, n) -> new Localidad(rs.getString(1), rs.getString(2), rs.getString(3))),
            opciones("SELECT cod_proveedor, razon_social FROM proveedor ORDER BY razon_social"),
            opciones("SELECT t.dni, concat_ws(' ', p.nombre, p.ap_paterno, p.ap_materno) FROM trabajador t JOIN persona p ON p.codigo_persona = t.codigo_persona ORDER BY 2"),
            jdbc.query("SELECT cod_contrato, cod_contrato, ruc FROM contrato_vale ORDER BY cod_contrato",
                (rs, n) -> new Contrato(rs.getString(1), rs.getString(2), rs.getString(3))),
            opciones("SELECT cod_centro_costo, descripcion FROM centro_costo ORDER BY descripcion"),
            opciones("SELECT codigo::text, concat_ws(' - ', descripcion, placa) FROM unidad_maquinaria ORDER BY descripcion, codigo")
        );
    }

    private List<Opcion> opciones(String sql) {
        return jdbc.query(sql, (rs, n) -> new Opcion(rs.getString(1), rs.getString(2)));
    }

    public record Opcion(String codigo, String descripcion) {}
    public record Localidad(String codigo, String descripcion, String codigoZonal) {}
    public record Contrato(String codigo, String descripcion, String codigoProveedor) {}
    public record Catalogos(List<Opcion> zonales, List<Localidad> localidades, List<Opcion> proveedores,
                            List<Opcion> trabajadores, List<Contrato> contratos, List<Opcion> centrosCosto,
                            List<Opcion> unidades) {}
}

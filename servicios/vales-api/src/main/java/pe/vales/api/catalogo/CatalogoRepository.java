package pe.vales.api.catalogo;

import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.DataClassRowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import pe.vales.api.catalogo.CatalogoDtos.*;

@Repository
public class CatalogoRepository {
    private final NamedParameterJdbcTemplate jdbc;

    public CatalogoRepository(NamedParameterJdbcTemplate jdbc) { this.jdbc = jdbc; }

    public List<Zonal> zonales() {
        return listar("SELECT id_zona AS id, nom_zona AS nombre FROM zonal ORDER BY id_zona", Zonal.class);
    }

    public List<Localidad> localidades(String zonal) {
        return jdbc.query("""
            SELECT id_localidad AS id, TRIM(nom_localidad) AS nombre, id_zona FROM localidad
            WHERE (CAST(:z AS VARCHAR) IS NULL OR id_zona = :z) ORDER BY id_localidad""",
            new MapSqlParameterSource("z", zonal), new DataClassRowMapper<>(Localidad.class));
    }

    public List<Proveedor> proveedores() {
        return listar("SELECT cod_proveedor AS ruc, razon_social FROM proveedor ORDER BY razon_social", Proveedor.class);
    }

    public List<CentroCosto> centrosCosto() {
        return listar("SELECT cod_centro_costo AS codigo, TRIM(descripcion) AS descripcion FROM centro_costo ORDER BY cod_centro_costo",
            CentroCosto.class);
    }

    public List<Unidad> unidades() {
        return listar("SELECT codigo, descripcion, tipo_vehiculo, placa FROM unidad_maquinaria ORDER BY codigo", Unidad.class);
    }

    public List<Estado> estados() {
        return listar("SELECT codigo, descripcion FROM estado_vale ORDER BY codigo", Estado.class);
    }

    public List<UnidadOrganizativa> unidadesOrganizativas() {
        return listar("""
            SELECT cod_uni_organizativa AS codigo, unidad_organizativa AS nombre, estado
            FROM unidad_organizativa ORDER BY cod_uni_organizativa""", UnidadOrganizativa.class);
    }

    private <T> List<T> listar(String sql, Class<T> tipo) {
        return jdbc.query(sql, Map.of(), new DataClassRowMapper<>(tipo));
    }
}

package pe.vales.api.catalogo;

/** DTOs de los catálogos (tablas pequeñas de referencia). */
public final class CatalogoDtos {
    private CatalogoDtos() {}

    public record Zonal(String id, String nombre) {}
    public record Localidad(String id, String nombre, String idZona) {}
    public record Proveedor(String ruc, String razonSocial) {}
    public record CentroCosto(String codigo, String descripcion) {}
    public record Unidad(Integer codigo, String descripcion, String tipoVehiculo, String placa) {}
    public record Estado(Integer codigo, String descripcion) {}
    public record UnidadOrganizativa(String codigo, String nombre, Boolean estado) {}
}

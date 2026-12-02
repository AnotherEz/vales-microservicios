package pe.vales.api.trabajador;

public record TrabajadorDto(
        String dni, String nombreCompleto, Boolean activo,
        String codCentroCosto, String centroCosto,
        String codUnidadOrganizativa, String unidadOrganizativa) {}

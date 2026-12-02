package com.vales.emision;

import java.math.BigDecimal;

public record SolicitudEmision(
    String codigoZonal, String codigoLocalidad, String codigoProveedor, String codigoTrabajador,
    String contrato, String suministro, BigDecimal cantidad, BigDecimal precio,
    String centroCosto, Integer unidad, String observacion, String usuario
) {
    public void validar() {
        obligatorio(codigoZonal, 2, "zonal");
        obligatorio(codigoLocalidad, 2, "localidad");
        obligatorio(codigoProveedor, 11, "proveedor");
        obligatorio(codigoTrabajador, 8, "trabajador");
        longitud(contrato, 10, "contrato");
        longitud(suministro, 15, "suministro");
        longitud(centroCosto, 15, "centro de costo");
        longitud(usuario, 8, "usuario");
        numero(cantidad, "cantidad");
        numero(precio, "precio");
    }

    private static void obligatorio(String valor, int maximo, String campo) {
        if (valor == null || valor.isBlank()) throw new IllegalArgumentException("Seleccione " + campo + ".");
        longitud(valor, maximo, campo);
    }

    private static void longitud(String valor, int maximo, String campo) {
        if (valor != null && valor.length() > maximo) throw new IllegalArgumentException("La longitud de " + campo + " excede el límite permitido.");
    }

    private static void numero(BigDecimal valor, String campo) {
        if (valor != null && (valor.scale() > 2 || valor.precision() - valor.scale() > 12)) {
            throw new IllegalArgumentException("El valor de " + campo + " admite hasta 12 enteros y 2 decimales.");
        }
    }
}

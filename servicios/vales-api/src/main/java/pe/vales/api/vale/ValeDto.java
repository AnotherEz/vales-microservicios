package pe.vales.api.vale;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ValeDto(
        String codigoVale,
        String codZonal, String zonal,
        String codLocalidad, String localidad,
        String codProveedor, String proveedor,
        String nroContrato,
        String dniTrabajador, String trabajador,
        LocalDateTime fechaEmision,
        String idSuministro,
        BigDecimal cantidadEmitida, BigDecimal precioContrato,
        String codCentroCosto, String centroCosto,
        Integer codigoUnidadMovil, String unidad, String placa,
        Integer estadoVale, String estadoDescripcion,
        String observacion,
        LocalDateTime fechaConsumo,
        BigDecimal cantidadConsumida, BigDecimal precioReal, BigDecimal importe,
        String ticket, String usuario,
        Integer codigoFactura,
        String observacionAnulacion,
        LocalDateTime fechaAutorizacion, LocalDateTime fechaAnulacion,
        Integer estadoComprobante) {}

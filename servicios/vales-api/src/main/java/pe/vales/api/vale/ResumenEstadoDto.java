package pe.vales.api.vale;

import java.math.BigDecimal;

/** Totales de vales agrupados por estado. */
public record ResumenEstadoDto(
        Integer estadoVale, String estadoDescripcion, Long cantidad,
        BigDecimal importeTotal, BigDecimal cantidadEmitida, BigDecimal cantidadConsumida) {}

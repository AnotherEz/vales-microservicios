package pe.vales.api.contrato;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Contrato con el importe ya consumido (excluye vales anulados). */
public record ContratoDto(
        String codContrato, String ruc, String proveedor, BigDecimal montoTotal,
        LocalDate fechaInicio, LocalDate fechaFin, String observacion, Boolean estado,
        BigDecimal importeConsumido) {}

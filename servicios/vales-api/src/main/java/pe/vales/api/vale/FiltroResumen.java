package pe.vales.api.vale;

import static pe.vales.api.comun.Textos.normalizar;

import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;

public record FiltroResumen(
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta,
        String zonal, String proveedor) {

    public FiltroResumen {
        zonal = normalizar(zonal);
        proveedor = normalizar(proveedor);
    }
}

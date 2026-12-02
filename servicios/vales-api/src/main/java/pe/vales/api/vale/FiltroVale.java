package pe.vales.api.vale;

import static pe.vales.api.comun.Textos.normalizar;

import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;

/** Filtros opcionales de búsqueda de vales (se enlazan directo desde los query params). */
public record FiltroVale(
        Integer estado, String zonal, String localidad, String proveedor, String contrato,
        String trabajador, String centroCosto, Integer unidad, String ticket, String suministro,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta,
        String q) {

    public FiltroVale {
        zonal = normalizar(zonal);
        localidad = normalizar(localidad);
        proveedor = normalizar(proveedor);
        contrato = normalizar(contrato);
        trabajador = normalizar(trabajador);
        centroCosto = normalizar(centroCosto);
        ticket = normalizar(ticket);
        suministro = normalizar(suministro);
        q = normalizar(q);
    }

    public static FiltroVale porTrabajador(String dni) {
        return new FiltroVale(null, null, null, null, null, dni, null, null, null, null, null, null, null);
    }
}

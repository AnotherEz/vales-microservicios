package com.vales.emision;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ServicioEmision {
    // INTEGRACIÓN: código de 10 dígitos AAAAMM + correlativo de 4 (formato común a todos los servicios).
    private static final DateTimeFormatter MES = DateTimeFormatter.ofPattern("uuuuMM");
    private final JdbcTemplate jdbc;
    private final RepositorioVales repositorio;

    public ServicioEmision(JdbcTemplate jdbc, RepositorioVales repositorio) {
        this.jdbc = jdbc;
        this.repositorio = repositorio;
    }

    @Transactional
    public ValeEmitido emitir(SolicitudEmision solicitud) {
        validar(solicitud);
        LocalDate fecha = jdbc.queryForObject("SELECT CURRENT_DATE", LocalDate.class);
        int periodo = fecha.getYear() * 100 + fecha.getMonthValue();
        jdbc.execute("SELECT pg_advisory_xact_lock(1447120453, " + periodo + ")");
        Integer ultimo = jdbc.queryForObject("""
            SELECT COALESCE(MAX(RIGHT(codigo_vale, 4)::integer), 0)
            FROM logis_vales
            WHERE codigo_vale ~ '^[0-9]{10}$'
              AND LEFT(codigo_vale, 6) = ?
            """, Integer.class, fecha.format(MES));
        String codigo = generarCodigo(fecha, ultimo);
        return new ValeEmitido(codigo, repositorio.guardar(codigo, solicitud));
    }

    @Transactional
    public boolean actualizar(String codigo, SolicitudEmision solicitud) {
        validar(solicitud);
        return repositorio.actualizar(codigo, solicitud) == 1;
    }

    private void validar(SolicitudEmision solicitud) {
        solicitud.validar();
        if (!Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS (SELECT 1 FROM localidad WHERE id_localidad = ? AND id_zona = ?)", Boolean.class, solicitud.codigoLocalidad(), solicitud.codigoZonal()))) {
            throw new IllegalArgumentException("La localidad no corresponde a la zonal seleccionada.");
        }
        if (solicitud.contrato() != null && !solicitud.contrato().isBlank() &&
            !Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS (SELECT 1 FROM contrato_vale WHERE cod_contrato = ? AND ruc = ?)", Boolean.class, solicitud.contrato(), solicitud.codigoProveedor()))) {
            throw new IllegalArgumentException("El contrato no corresponde al proveedor seleccionado.");
        }
    }

    static String generarCodigo(LocalDate fecha, int ultimo) {
        if (ultimo >= 9999) throw new IllegalStateException("Se alcanzó el límite mensual de vales.");
        return String.format(Locale.ROOT, "%s%04d", fecha.format(MES), ultimo + 1);
    }

    public record ValeEmitido(String codigo, LocalDateTime fechaEmision) {}
}

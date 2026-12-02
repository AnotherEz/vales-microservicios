package com.vales.emision;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.transaction.support.TransactionTemplate;
import static org.junit.jupiter.api.Assertions.*;

@EnabledIfEnvironmentVariable(named = "PROBAR_POSTGRES", matches = "true")
class EdicionPostgresTest {
    @Test void editaYRevierteSinCambiarCodigoFechaNiEstado() {
        var source = new DriverManagerDataSource("jdbc:postgresql://localhost:5432/vales", "postgres", System.getenv("DB_PASSWORD"));
        var jdbc = new JdbcTemplate(source);
        var repo = new RepositorioVales(jdbc);
        var servicio = new ServicioEmision(jdbc, repo);
        new TransactionTemplate(new DataSourceTransactionManager(source)).executeWithoutResult(tx -> {
            try {
                var original = repo.listar().stream().filter(v -> "0001-09-11-2026".equals(v.codigo())).findFirst().orElseThrow();
                var cambios = new SolicitudEmision(original.codigoZonal(), original.codigoLocalidad(), original.codigoProveedor(),
                    original.codigoTrabajador(), original.contrato(), original.suministro(), original.cantidad(), original.precio(),
                    original.centroCosto(), original.unidad(), "Cambio temporal de prueba", original.usuario());
                assertTrue(servicio.actualizar(original.codigo(), cambios));
                var modificado = repo.listar().stream().filter(v -> v.codigo().equals(original.codigo())).findFirst().orElseThrow();
                assertEquals("Cambio temporal de prueba", modificado.observacion());
                assertEquals(original.fechaEmision(), modificado.fechaEmision());
                assertEquals(original.estadoCodigo(), modificado.estadoCodigo());
                assertFalse(servicio.actualizar("NO-EXISTE", cambios));
            } finally {
                tx.setRollbackOnly();
            }
        });
    }
}

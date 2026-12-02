package com.vales.emision;

import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class ServicioEmisionTest {
    @Test void codigoConCorrelativoYFecha() {
        assertEquals("2026100001", ServicioEmision.generarCodigo(LocalDate.of(2026, 10, 15), 0));
        assertEquals("2026110043", ServicioEmision.generarCodigo(LocalDate.of(2026, 11, 2), 42));
    }

    @Test void impideExcederCuatroDigitos() {
        assertThrows(IllegalStateException.class, () -> ServicioEmision.generarCodigo(LocalDate.now(), 9999));
    }
}

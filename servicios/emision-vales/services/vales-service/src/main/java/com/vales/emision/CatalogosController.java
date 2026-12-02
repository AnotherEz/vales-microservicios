package com.vales.emision;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class CatalogosController {
    private final CatalogosEmision catalogos;

    public CatalogosController(CatalogosEmision catalogos) {
        this.catalogos = catalogos;
    }

    @GetMapping("/api/emision/catalogos")
    public CatalogosEmision.Catalogos consultar() {
        return catalogos.consultar();
    }
}

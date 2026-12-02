package com.servicesvales.controller;

import com.servicesvales.dto.ContextoResponse;
import com.servicesvales.dto.LoteValesRequest;
import com.servicesvales.service.ValeService;
import java.security.Principal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/vales")
public class ValeController {
    private final ValeService vales;

    public ValeController(ValeService vales) {
        this.vales = vales;
    }

    @PostMapping("/autorizacion")
    public ContextoResponse autorizar(Principal principal, @RequestBody LoteValesRequest datos) {
        return ContextoResponse.desde(vales.autorizar(principal.getName(), datos.aModelo()));
    }

}

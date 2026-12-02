package com.servicesvales.service;

import com.servicesvales.model.ContextoAplicacion;
import com.servicesvales.model.LoteVales;
import com.servicesvales.repository.ValeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ValeService {
    private final ValeRepository vales;
    private final UsuarioService usuarios;
    private final SesionService sesiones;

    public ValeService(ValeRepository vales, UsuarioService usuarios, SesionService sesiones) {
        this.vales = vales;
        this.usuarios = usuarios;
        this.sesiones = sesiones;
    }

    @Transactional
    public ContextoAplicacion autorizar(String login, LoteVales lote) {
        int actor = usuarios.identificarActor(login);
        vales.autorizar(actor, lote);
        return sesiones.contexto(actor);
    }

}

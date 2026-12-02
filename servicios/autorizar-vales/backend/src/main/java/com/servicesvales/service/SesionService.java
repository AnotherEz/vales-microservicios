package com.servicesvales.service;

import com.servicesvales.model.ContextoAplicacion;
import com.servicesvales.repository.ConsultaValeRepository;
import com.servicesvales.repository.SesionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SesionService {
    private final UsuarioService usuarios;
    private final SesionRepository sesiones;
    private final ConsultaValeRepository consultas;

    public SesionService(UsuarioService usuarios, SesionRepository sesiones,
                         ConsultaValeRepository consultas) {
        this.usuarios = usuarios;
        this.sesiones = sesiones;
        this.consultas = consultas;
    }

    @Transactional(readOnly = true)
    public ContextoAplicacion cargar(String login) {
        return contexto(usuarios.identificarActor(login));
    }

    ContextoAplicacion contexto(int actor) {
        return new ContextoAplicacion(sesiones.consultarCuenta(actor), consultas.listarDocumentos(actor));
    }
}

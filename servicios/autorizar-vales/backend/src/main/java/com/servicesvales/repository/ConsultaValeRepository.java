package com.servicesvales.repository;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Repository
public class ConsultaValeRepository {
    private final JdbcClient jdbc;
    private final ObjectMapper json;

    public ConsultaValeRepository(JdbcClient jdbc, ObjectMapper json) {
        this.jdbc = jdbc;
        this.json = json;
    }

    public JsonNode listarDocumentos(int actor) {
        String documentos = jdbc.sql("SELECT vales.listar_documentos_aplicacion(:actor)::text")
                .param("actor", actor).query(String.class).single();
        return json.readTree(documentos);
    }

}

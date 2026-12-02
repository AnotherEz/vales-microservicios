package com.servicesvales.dto;

import com.servicesvales.model.ContextoAplicacion;
import tools.jackson.databind.JsonNode;

public record ContextoResponse(JsonNode cuenta, JsonNode vales) {
    public static ContextoResponse desde(ContextoAplicacion contexto) {
        return new ContextoResponse(contexto.cuenta(), contexto.vales());
    }
}

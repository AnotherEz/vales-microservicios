package com.servicesvales.repository;

import com.servicesvales.model.LoteVales;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.SqlArrayValue;
import org.springframework.stereotype.Repository;

@Repository
public class ValeRepository {
    private final JdbcClient jdbc;

    public ValeRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public void autorizar(int actor, LoteVales lote) {
        jdbc.sql("SELECT count(*) FROM vales.autorizar_vales(:actor, :ids)")
                .param("actor", actor).param("ids", new SqlArrayValue("bigint", lote.ids().toArray()))
                .query(Long.class).single();
    }

}

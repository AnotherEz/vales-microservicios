package com.servicesvales.local;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.List;

/** Prepara el esquema de Vales v1 y registra cada migración en su propia transacción. */
final class MigradorPostgres {
    static final String APP_USER = "vales_app";
    static final String EXTERNAL_APP_USER = "vales_v1_conexion";
    static final String DATABASE = "services_vales_v1";

    private static final List<String> MIGRACIONES = List.of(
            "01-esquema.sql", "02-autorizacion.sql", "03-datos-prueba.sql");

    private MigradorPostgres() {}

    static void preparar(String urlServidor, String urlAplicacion, String propietario,
                         String clavePropietario, String appPassword) throws Exception {
        try (Connection connection = DriverManager.getConnection(urlServidor, propietario, clavePropietario);
             var statement = connection.createStatement()) {
            try (var result = statement.executeQuery("SELECT 1 FROM pg_roles WHERE rolname = 'vales_app'")) {
                if (!result.next()) {
                    result.close();
                    statement.execute("CREATE ROLE vales_app LOGIN PASSWORD '" + appPassword + "'");
                }
            }
            try (var result = statement.executeQuery("SELECT 1 FROM pg_database WHERE datname = 'services_vales_v1'")) {
                if (!result.next()) {
                    result.close();
                    statement.execute("CREATE DATABASE services_vales_v1");
                }
            }
        }
        prepararEsquema(urlAplicacion, propietario, clavePropietario, APP_USER);
    }

    static void prepararEsquema(String url, String propietario, String clavePropietario, String usuarioAplicacion)
            throws IOException, SQLException {
        if (!List.of(APP_USER, EXTERNAL_APP_USER).contains(usuarioAplicacion))
            throw new IllegalArgumentException("Cuenta de conexión de Vales v1 desconocida.");

        try (Connection connection = DriverManager.getConnection(url, propietario, clavePropietario)) {
            // INTEGRACIÓN: se admite cualquier nombre de base (la base unificada).
            try (var statement = connection.createStatement()) {
                statement.execute("SELECT pg_advisory_lock(20261110, 1)");
                statement.execute("""
                        CREATE TABLE IF NOT EXISTS public.vales_migracion (
                            archivo text PRIMARY KEY, aplicado_en timestamptz NOT NULL DEFAULT now()
                        )
                        """);
            }
            for (String migration : MIGRACIONES) migrar(connection, migration, usuarioAplicacion);
        }
    }

    private static boolean aplicada(Connection connection, String name) throws SQLException {
        try (var check = connection.prepareStatement("SELECT 1 FROM public.vales_migracion WHERE archivo = ?")) {
            check.setString(1, name);
            try (var result = check.executeQuery()) {
                return result.next();
            }
        }
    }

    private static void migrar(Connection connection, String name, String usuarioAplicacion) throws IOException, SQLException {
        if (aplicada(connection, name)) return;
        String sql;
        try (InputStream stream = BaseLocal.class.getResourceAsStream("/db/" + name)) {
            if (stream == null) throw new IOException("No se encontró la migración " + name);
            sql = new String(stream.readAllBytes(), StandardCharsets.UTF_8)
                    .replace("@usuario_aplicacion@", usuarioAplicacion)
                    .replaceFirst("(?m)^BEGIN;\\s*$", "")
                    .replaceFirst("(?m)^COMMIT;\\s*$", "");
        }
        connection.setAutoCommit(false);
        try (var script = connection.createStatement();
             var insert = connection.prepareStatement("INSERT INTO public.vales_migracion (archivo) VALUES (?)")) {
            script.execute(sql);
            insert.setString(1, name);
            insert.executeUpdate();
            connection.commit();
        } catch (SQLException error) {
            connection.rollback();
            throw new SQLException("No se pudo aplicar " + name, error.getSQLState(), error);
        } finally {
            connection.setAutoCommit(true);
        }
    }
}

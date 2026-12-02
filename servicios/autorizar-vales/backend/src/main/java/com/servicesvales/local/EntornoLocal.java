package com.servicesvales.local;

import java.io.IOException;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.Properties;

/** Configuración local del servicio de autorización. */
public final class EntornoLocal {
    static final String HOST = "127.0.0.1";
    private static final Path ARCHIVO_ENV = Path.of(".env");

    private EntornoLocal() {}

    public static Path directorio() {
        return Path.of(".local").toAbsolutePath().normalize();
    }

    public static Properties cargar() throws IOException {
        if (Files.notExists(ARCHIVO_ENV))
            Files.copy(Path.of(".env.example"), ARCHIVO_ENV, StandardCopyOption.COPY_ATTRIBUTES);

        var env = new Properties();
        try (var reader = Files.newBufferedReader(ARCHIVO_ENV)) {
            env.load(reader);
        }
        return env;
    }

    public static int puertoWeb(Properties env) {
        return Integer.parseInt(env.getProperty("VALES_PORT", "8081").strip());
    }

    public static Map<String, Object> prepararBaseExterna(Properties env) throws Exception {
        String modo = env.getProperty("VALES_DB_MODE", "local").strip();
        if ("local".equals(modo)) return Map.of();
        if (!"externa".equals(modo))
            throw new IOException("Define VALES_DB_MODE como local o externa en .env.");

        String url = env.getProperty("VALES_DB_URL", "").strip();
        String usuario = env.getProperty("VALES_DB_USER", "").strip();
        String propietario = env.getProperty("VALES_DB_MIGRATION_USER", "").strip();
        String clave = env.getProperty("VALES_DB_PASSWORD", "");
        String clavePropietario = env.getProperty("VALES_DB_MIGRATION_PASSWORD", "");
        // INTEGRACIÓN: se acepta cualquier URL PostgreSQL (base compartida), no solo 127.0.0.1:5432/services_vales_v1.
        // INTEGRACIÓN: el pooler de Supabase exige el usuario como "<rol>.<proyecto>" (vales_v1_conexion.abcd1234);
        // la validación y los GRANT usan el nombre base del rol, el inicio de sesión usa el nombre completo.
        String usuarioBase = usuario.replaceFirst("\\..*$", "");
        String propietarioBase = propietario.replaceFirst("\\..*$", "");
        if (!url.startsWith("jdbc:postgresql://")
                || !usuarioBase.equals(MigradorPostgres.EXTERNAL_APP_USER)
                || !propietarioBase.equals("vales_v1_owner"))
            throw new IOException("Configura en .env una URL jdbc:postgresql:// y las cuentas vales_v1_owner / vales_v1_conexion.");
        if (clave.isBlank() || clavePropietario.isBlank())
            throw new IOException("Completa las claves de conexión y migración de Vales v1 en .env.");

        MigradorPostgres.prepararEsquema(url, propietario, clavePropietario, usuarioBase);
        return Map.of(
                "spring.datasource.url", url,
                "spring.datasource.username", usuario,
                "spring.datasource.password", clave);
    }

    static int puertoLibre(int puerto) throws IOException {
        try (var socket = new ServerSocket(puerto, 1, InetAddress.getByName(HOST))) {
            return socket.getLocalPort();
        }
    }
}

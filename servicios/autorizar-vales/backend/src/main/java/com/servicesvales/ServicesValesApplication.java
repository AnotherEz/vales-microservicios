package com.servicesvales;

import com.servicesvales.local.BaseLocal;
import com.servicesvales.local.EntornoLocal;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.Map;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.web.server.servlet.context.ServletWebServerApplicationContext;
import org.springframework.context.ApplicationListener;
import org.springframework.core.env.MapPropertySource;

@SpringBootApplication
public class ServicesValesApplication {
    public static void main(String[] args) throws Exception {
        SpringApplication app = new SpringApplication(ServicesValesApplication.class);
        app.addListeners((ApplicationListener<ApplicationReadyEvent>) event -> {
            if (event.getApplicationContext() instanceof ServletWebServerApplicationContext web) {
                System.out.println("Vales listo en http://127.0.0.1:" + web.getWebServer().getPort());
            }
        });
        if (System.getProperty("jdk.net.unixdomain.tmpdir") == null)
            System.setProperty("jdk.net.unixdomain.tmpdir", Path.of(".").toAbsolutePath().normalize().toString());
        var configuracion = EntornoLocal.cargar();
        int puertoWeb = EntornoLocal.puertoWeb(configuracion);
        var baseExterna = EntornoLocal.prepararBaseExterna(configuracion);
        if (!baseExterna.isEmpty()) {
            var propiedades = new HashMap<>(baseExterna);
            propiedades.put("server.port", puertoWeb);
            iniciar(app, propiedades, args);
            return;
        }
        Path directorio = EntornoLocal.directorio();
        BaseLocal local = BaseLocal.iniciar(directorio);
        Runtime.getRuntime().addShutdownHook(new Thread(local::close, "postgres-local"));
        try {
            var propiedades = new HashMap<>(local.propiedades());
            propiedades.put("server.port", puertoWeb);
            iniciar(app, propiedades, args);
        } catch (Exception error) {
            local.close();
            throw error;
        }
    }

    private static void iniciar(SpringApplication app, Map<String, Object> propiedades, String[] args) {
        app.addInitializers(context -> context.getEnvironment().getPropertySources()
                .addFirst(new MapPropertySource("vales-local", propiedades)));
        app.run(args);
    }
}

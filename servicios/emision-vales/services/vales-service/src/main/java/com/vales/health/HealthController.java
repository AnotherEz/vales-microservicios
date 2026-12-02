package com.vales.health;

import java.sql.Connection;
import java.sql.SQLException;
import javax.sql.DataSource;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HealthController {
    private final DataSource dataSource;

    public HealthController(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @GetMapping("/health")
    public ResponseEntity<HealthResponse> health() {
        try (Connection connection = dataSource.getConnection()) {
            if (connection.isValid(3)) {
                return ResponseEntity.ok(new HealthResponse("UP"));
            }
        } catch (SQLException ignored) {
            // Do not expose database errors through the technical endpoint.
        }
        return ResponseEntity.status(503).body(new HealthResponse("DOWN"));
    }

    public record HealthResponse(String status) {}
}

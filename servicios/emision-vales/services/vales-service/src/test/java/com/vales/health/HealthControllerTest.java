package com.vales.health;

import java.lang.reflect.Proxy;
import java.sql.Connection;
import java.sql.SQLException;
import java.util.concurrent.atomic.AtomicBoolean;
import javax.sql.DataSource;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class HealthControllerTest {
    @Test void returnsUpAndClosesValidConnection() {
        AtomicBoolean closed = new AtomicBoolean();
        Connection connection = (Connection) Proxy.newProxyInstance(getClass().getClassLoader(), new Class<?>[]{Connection.class}, (proxy, method, args) -> {
            if (method.getName().equals("isValid")) return true;
            if (method.getName().equals("close")) closed.set(true);
            return null;
        });
        DataSource source = (DataSource) Proxy.newProxyInstance(getClass().getClassLoader(), new Class<?>[]{DataSource.class}, (proxy, method, args) -> connection);
        var response = new HealthController(source).health();
        assertEquals(200, response.getStatusCode().value());
        assertEquals("UP", response.getBody().status());
        assertTrue(closed.get());
    }

    @Test void hidesDatabaseFailure() {
        DataSource source = (DataSource) Proxy.newProxyInstance(getClass().getClassLoader(), new Class<?>[]{DataSource.class}, (proxy, method, args) -> { throw new SQLException("secret internal detail"); });
        var response = new HealthController(source).health();
        assertEquals(503, response.getStatusCode().value());
        assertEquals("DOWN", response.getBody().status());
    }
}

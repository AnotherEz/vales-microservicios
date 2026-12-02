package pe.vales.api.comun;

import java.util.ArrayList;
import java.util.List;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;

/** Acumula condiciones opcionales con sus parámetros nombrados (nunca concatena valores del usuario). */
public class CondicionesSql {
    private final List<String> condiciones = new ArrayList<>();
    private final MapSqlParameterSource parametros = new MapSqlParameterSource();

    /** Agrega la condición solo si el valor no es null. La condición debe usar ":nombre". */
    public CondicionesSql si(Object valor, String condicion, String nombre) {
        if (valor != null) {
            condiciones.add(condicion);
            parametros.addValue(nombre, valor);
        }
        return this;
    }

    public MapSqlParameterSource parametros() { return parametros; }

    /** Texto " <prefijo> c1 AND c2 ..." o vacío si no hay condiciones. */
    public String unir(String prefijo) {
        return condiciones.isEmpty() ? "" : " " + prefijo + " " + String.join(" AND ", condiciones);
    }
}

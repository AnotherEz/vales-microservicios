package pe.vales.api.comun;

public final class Textos {
    private Textos() {}

    /** Devuelve el texto sin espacios extremos, o null si viene vacío. */
    public static String normalizar(String s) { return s == null || s.isBlank() ? null : s.trim(); }

    /** Patrón ILIKE "contiene", escapando los comodines del usuario. */
    public static String patronContiene(String s) {
        return s == null ? null : "%" + s.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
    }
}

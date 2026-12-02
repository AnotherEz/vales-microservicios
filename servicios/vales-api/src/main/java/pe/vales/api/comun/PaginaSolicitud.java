package pe.vales.api.comun;

/** Parámetros de paginación y orden ya normalizados (page >= 0, 1 <= size <= 200). */
public record PaginaSolicitud(int page, int size, String sort, boolean ascendente) {

    public static final int TAMANO_MAXIMO = 200;

    public PaginaSolicitud {
        page = Math.max(page, 0);
        size = Math.min(Math.max(size, 1), TAMANO_MAXIMO);
    }

    public static PaginaSolicitud de(int page, int size, String sort, String dir) {
        return new PaginaSolicitud(page, size, sort, "asc".equalsIgnoreCase(dir));
    }

    public long offset() { return (long) page * size; }
}

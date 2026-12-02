package pe.vales.api.comun;

import java.util.List;

/** Página de resultados devuelta por los endpoints paginados. */
public record Pagina<T>(List<T> content, int page, int size, long totalElements, int totalPages) {

    public static <T> Pagina<T> de(List<T> content, PaginaSolicitud s, long total) {
        return new Pagina<>(content, s.page(), s.size(), total, (int) Math.ceil(total / (double) s.size()));
    }
}

package pe.vales.api.comun.error;

public class NoEncontradoException extends RuntimeException {
    public NoEncontradoException(String recurso, String id) { super(recurso + " " + id + " no existe"); }
}

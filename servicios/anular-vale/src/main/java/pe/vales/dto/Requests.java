package pe.vales.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class Requests {
    private Requests() {}

    public record Anular(
            @NotBlank @Size(min = 5, max = 500, message = "Indica el motivo (mínimo 5 caracteres)") String motivo) {}
}

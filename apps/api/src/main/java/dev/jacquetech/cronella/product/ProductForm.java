package dev.jacquetech.cronella.product;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Campos de texto do formulário multipart de produto (a foto vem como parte separada). */
public record ProductForm(
        @NotBlank(message = "Dê um nome ao produto.")
        @Size(max = 80, message = "Use no máximo 80 caracteres.")
        String name,

        @Size(max = 60, message = "Use no máximo 60 caracteres.")
        String brand,

        @NotNull(message = "Escolha hidratação, nutrição ou reconstrução.")
        Category category,

        @Size(max = 600, message = "Use no máximo 600 caracteres.")
        String instructions,

        Boolean removePhoto
) {

    public boolean shouldRemovePhoto() {
        return Boolean.TRUE.equals(removePhoto);
    }
}

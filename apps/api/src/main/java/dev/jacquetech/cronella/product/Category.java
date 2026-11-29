package dev.jacquetech.cronella.product;

/** Etapas do cronograma capilar. A categoria é sempre escolhida manualmente pela pessoa. */
public enum Category {
    HYDRATION("Hidratação"),
    NUTRITION("Nutrição"),
    RECONSTRUCTION("Reconstrução");

    private final String label;

    Category(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }
}

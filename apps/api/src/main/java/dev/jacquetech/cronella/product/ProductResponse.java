package dev.jacquetech.cronella.product;

import java.time.Instant;
import java.util.UUID;

public record ProductResponse(
        UUID id,
        String name,
        String brand,
        Category category,
        String categoryLabel,
        String instructions,
        String photoUrl,
        Instant createdAt,
        Instant updatedAt
) {

    public static ProductResponse from(Product product) {
        String photoUrl = product.getPhotoKey() == null ? null
                : "/api/v1/products/" + product.getId() + "/photo?v=" + product.getUpdatedAt().toEpochMilli();
        return new ProductResponse(
                product.getId(),
                product.getName(),
                product.getBrand(),
                product.getCategory(),
                product.getCategory().label(),
                product.getInstructions(),
                photoUrl,
                product.getCreatedAt(),
                product.getUpdatedAt());
    }
}

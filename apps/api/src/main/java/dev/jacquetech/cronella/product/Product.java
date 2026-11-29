package dev.jacquetech.cronella.product;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "products")
public class Product {

    @Id
    private UUID id;

    @Column(name = "session_id", nullable = false, updatable = false)
    private UUID sessionId;

    @Column(nullable = false, length = 80)
    private String name;

    @Column(length = 60)
    private String brand;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Category category;

    @Column(length = 600)
    private String instructions;

    @Column(name = "photo_key", length = 80)
    private String photoKey;

    @Column(name = "photo_type", length = 30)
    private String photoType;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Product() {
    }

    public Product(UUID id, UUID sessionId, Instant now) {
        this.id = id;
        this.sessionId = sessionId;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public void update(String name, String brand, Category category, String instructions, Instant now) {
        this.name = name;
        this.brand = brand;
        this.category = category;
        this.instructions = instructions;
        this.updatedAt = now;
    }

    public void setPhoto(String key, String mediaType, Instant now) {
        this.photoKey = key;
        this.photoType = mediaType;
        this.updatedAt = now;
    }

    public UUID getId() {
        return id;
    }

    public UUID getSessionId() {
        return sessionId;
    }

    public String getName() {
        return name;
    }

    public String getBrand() {
        return brand;
    }

    public Category getCategory() {
        return category;
    }

    public String getInstructions() {
        return instructions;
    }

    public String getPhotoKey() {
        return photoKey;
    }

    public String getPhotoType() {
        return photoType;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}

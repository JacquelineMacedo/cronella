package dev.jacquetech.cronella.product;

import dev.jacquetech.cronella.common.ApiException;
import dev.jacquetech.cronella.upload.PhotoStorage;
import java.nio.file.Path;
import java.time.Clock;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class ProductService {

    public record Photo(Path path, String mediaType) {
    }

    private final ProductRepository products;
    private final PhotoStorage storage;
    private final Clock clock;

    public ProductService(ProductRepository products, PhotoStorage storage, Clock clock) {
        this.products = products;
        this.storage = storage;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<Product> list(UUID sessionId) {
        return products.findBySessionIdOrderByCreatedAtAscIdAsc(sessionId);
    }

    @Transactional(readOnly = true)
    public Product get(UUID sessionId, UUID productId) {
        return products.findByIdAndSessionId(productId, sessionId)
                .orElseThrow(() -> ApiException.notFound("PRODUCT_NOT_FOUND", "Produto não encontrado."));
    }

    @Transactional
    public Product create(UUID sessionId, ProductForm form, MultipartFile photo) {
        Product product = new Product(UUID.randomUUID(), sessionId, clock.instant());
        product.update(clean(form.name()), clean(form.brand()), form.category(), clean(form.instructions()), clock.instant());
        if (photo != null && !photo.isEmpty()) {
            PhotoStorage.StoredPhoto stored = storage.store(photo);
            product.setPhoto(stored.key(), stored.type().mediaType(), clock.instant());
        }
        return products.save(product);
    }

    @Transactional
    public Product update(UUID sessionId, UUID productId, ProductForm form, MultipartFile photo) {
        Product product = get(sessionId, productId);
        product.update(clean(form.name()), clean(form.brand()), form.category(), clean(form.instructions()), clock.instant());
        String previousKey = product.getPhotoKey();
        if (photo != null && !photo.isEmpty()) {
            PhotoStorage.StoredPhoto stored = storage.store(photo);
            product.setPhoto(stored.key(), stored.type().mediaType(), clock.instant());
            storage.delete(previousKey);
        } else if (form.shouldRemovePhoto()) {
            product.setPhoto(null, null, clock.instant());
            storage.delete(previousKey);
        }
        return product;
    }

    @Transactional
    public void delete(UUID sessionId, UUID productId) {
        Product product = get(sessionId, productId);
        products.delete(product);
        storage.delete(product.getPhotoKey());
    }

    @Transactional(readOnly = true)
    public Photo photo(UUID sessionId, UUID productId) {
        Product product = get(sessionId, productId);
        if (product.getPhotoKey() == null) {
            throw ApiException.notFound("PHOTO_NOT_FOUND", "Este produto ainda não tem foto.");
        }
        return new Photo(storage.load(product.getPhotoKey()), product.getPhotoType());
    }

    private static String clean(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.strip();
        return trimmed.isEmpty() ? null : trimmed;
    }
}

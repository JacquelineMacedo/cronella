package dev.jacquetech.cronella.product;

import dev.jacquetech.cronella.session.SessionFilter;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/products")
@Tag(name = "Produtos (prateleira)")
public class ProductController {

    private final ProductService service;

    public ProductController(ProductService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista os produtos da prateleira")
    public List<ProductResponse> list(@RequestAttribute(SessionFilter.ATTR) UUID sessionId) {
        return service.list(sessionId).stream().map(ProductResponse::from).toList();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Detalhe de um produto")
    public ProductResponse get(@RequestAttribute(SessionFilter.ATTR) UUID sessionId, @PathVariable UUID id) {
        return ProductResponse.from(service.get(sessionId, id));
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Cadastra um produto (multipart: campos + foto opcional)")
    public ResponseEntity<ProductResponse> create(@RequestAttribute(SessionFilter.ATTR) UUID sessionId,
                                                  @Valid @ModelAttribute ProductForm form,
                                                  @RequestPart(name = "photo", required = false) MultipartFile photo) {
        Product product = service.create(sessionId, form, photo);
        return ResponseEntity.created(URI.create("/api/v1/products/" + product.getId()))
                .body(ProductResponse.from(product));
    }

    @PutMapping(path = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Edita um produto; envie removePhoto=true para tirar a foto")
    public ProductResponse update(@RequestAttribute(SessionFilter.ATTR) UUID sessionId,
                                  @PathVariable UUID id,
                                  @Valid @ModelAttribute ProductForm form,
                                  @RequestPart(name = "photo", required = false) MultipartFile photo) {
        return ProductResponse.from(service.update(sessionId, id, form, photo));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Exclui um produto e a foto dele")
    public ResponseEntity<Void> delete(@RequestAttribute(SessionFilter.ATTR) UUID sessionId, @PathVariable UUID id) {
        service.delete(sessionId, id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/photo")
    @Operation(summary = "Foto do pote (somente para a sessão dona do produto)")
    public ResponseEntity<Resource> photo(@RequestAttribute(SessionFilter.ATTR) UUID sessionId, @PathVariable UUID id) {
        ProductService.Photo photo = service.photo(sessionId, id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(photo.mediaType()))
                .cacheControl(CacheControl.maxAge(7, TimeUnit.DAYS).cachePrivate())
                .header("X-Content-Type-Options", "nosniff")
                .body(new FileSystemResource(photo.path()));
    }
}

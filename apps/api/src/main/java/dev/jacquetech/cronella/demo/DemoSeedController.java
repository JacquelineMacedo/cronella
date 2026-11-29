package dev.jacquetech.cronella.demo;

import dev.jacquetech.cronella.product.Category;
import dev.jacquetech.cronella.product.ProductForm;
import dev.jacquetech.cronella.product.ProductResponse;
import dev.jacquetech.cronella.product.ProductService;
import dev.jacquetech.cronella.session.SessionFilter;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import java.util.UUID;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Dados de exemplo, isolados no perfil "demo" (nunca ativo em produção por padrão).
 * Produtos claramente rotulados como exemplo e sem fotos de marcas reais.
 */
@RestController
@Profile("demo")
@RequestMapping("/api/v1/demo")
@Tag(name = "Demonstração (perfil demo)")
public class DemoSeedController {

    private final ProductService products;

    public DemoSeedController(ProductService products) {
        this.products = products;
    }

    @PostMapping("/seed")
    @Operation(summary = "Coloca 3 produtos de exemplo na prateleira, se ela estiver vazia")
    public List<ProductResponse> seed(@RequestAttribute(SessionFilter.ATTR) UUID sessionId) {
        if (products.list(sessionId).isEmpty()) {
            products.create(sessionId, new ProductForm("Máscara de hidratação (exemplo)", null, Category.HYDRATION,
                    "Aplique no comprimento, deixe agir 10 minutos e enxágue.", null), null);
            products.create(sessionId, new ProductForm("Óleo de nutrição (exemplo)", null, Category.NUTRITION,
                    "Aplique no comprimento e nas pontas antes de lavar.", null), null);
            products.create(sessionId, new ProductForm("Máscara de reconstrução (exemplo)", null,
                    Category.RECONSTRUCTION, "Siga o tempo de pausa indicado na embalagem.", null), null);
        }
        return products.list(sessionId).stream().map(ProductResponse::from).toList();
    }
}

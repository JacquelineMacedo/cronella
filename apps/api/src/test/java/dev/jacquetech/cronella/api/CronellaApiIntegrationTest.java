package dev.jacquetech.cronella.api;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.nullValue;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import dev.jacquetech.cronella.session.SessionFilter;
import jakarta.servlet.http.Cookie;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

/**
 * Fluxo completo do episódio contra um PostgreSQL real (migrações Flyway incluídas):
 * sessão → cadastro com foto → dias seg/qua/sáb → cronograma → "hoje é dia de hidratação".
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CronellaApiIntegrationTest {

    /** Segunda-feira, 30/11/2026, meio-dia em São Paulo. */
    static final Instant NOW = Instant.parse("2026-11-30T15:00:00Z");

    static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0x0D, 'I', 'H', 'D', 'R'};

    @TestConfiguration
    static class FixedClock {
        @Bean
        @Primary
        Clock testClock() {
            return Clock.fixed(NOW, ZoneId.of("America/Sao_Paulo"));
        }
    }

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper json;

    @Test
    void fluxoFilmavelDoEpisodio() throws Exception {
        Cookie session = newSession();

        MvcResult created = mvc.perform(multipart("/api/v1/products")
                        .file(new MockMultipartFile("photo", "pote.png", "image/png", PNG))
                        .param("name", "Máscara Hidratante")
                        .param("category", "HYDRATION")
                        .param("instructions", "Aplicar no comprimento e deixar agir por 10 minutos.")
                        .cookie(session))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name", is("Máscara Hidratante")))
                .andExpect(jsonPath("$.categoryLabel", is("Hidratação")))
                .andExpect(jsonPath("$.photoUrl", startsWith("/api/v1/products/")))
                .andReturn();
        String productId = read(created).get("id").asText();

        mvc.perform(get("/api/v1/products/" + productId + "/photo").cookie(session))
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/png"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"));

        mvc.perform(post("/api/v1/routine/preview").cookie(session)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"washDays\":[6,1,3]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.washDays", hasSize(3)))
                .andExpect(jsonPath("$.totalSessions", is(12)))
                .andExpect(jsonPath("$.hydration", is(12)));

        mvc.perform(put("/api/v1/routine").cookie(session)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"washDays\":[1,3,6]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.startDate", is("2026-11-30")))
                .andExpect(jsonPath("$.endDate", is("2026-12-27")))
                .andExpect(jsonPath("$.sessions", hasSize(12)));

        // "Recarregar a página": nova leitura do banco devolve o mesmo plano.
        mvc.perform(get("/api/v1/routine").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sessions[0].date", is("2026-11-30")))
                .andExpect(jsonPath("$.sessions[0].category", is("HYDRATION")))
                .andExpect(jsonPath("$.sessions[0].product.name", is("Máscara Hidratante")));

        MvcResult today = mvc.perform(get("/api/v1/routine/today").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.washDay", is(true)))
                .andExpect(jsonPath("$.session.categoryLabel", is("Hidratação")))
                .andExpect(jsonPath("$.session.product.name", is("Máscara Hidratante")))
                .andExpect(jsonPath("$.next.date", is("2026-12-02")))
                .andReturn();
        String todaySessionId = read(today).get("session").get("id").asText();

        mvc.perform(put("/api/v1/routine/sessions/" + todaySessionId + "/completion").cookie(session)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"completed\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.completed", is(true)));

        mvc.perform(get("/api/v1/routine/today").param("date", "2026-12-01").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.washDay", is(false)))
                .andExpect(jsonPath("$.session", nullValue()));
    }

    @Test
    void excluirProdutoDeixaODiaSinalizadoSemQuebrarOCronograma() throws Exception {
        Cookie session = newSession();
        String productId = createProduct(session, "Máscara Hidratante", "HYDRATION");
        mvc.perform(put("/api/v1/routine").cookie(session)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"washDays\":[1]}"))
                .andExpect(status().isOk());

        mvc.perform(delete("/api/v1/products/" + productId).cookie(session)).andExpect(status().isNoContent());

        mvc.perform(get("/api/v1/routine").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sessions[0].productMissing", is(true)));
    }

    @Test
    void semCookieDeSessaoAApiRecusa() throws Exception {
        mvc.perform(get("/api/v1/products"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code", is("NO_SESSION")));
    }

    @Test
    void umaSessaoNaoEnxergaDadosDeOutra() throws Exception {
        Cookie owner = newSession();
        Cookie stranger = newSession();
        String productId = createProduct(owner, "Máscara Hidratante", "HYDRATION");

        mvc.perform(get("/api/v1/products/" + productId).cookie(stranger)).andExpect(status().isNotFound());
        mvc.perform(get("/api/v1/products").cookie(stranger))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void recusaUploadQueNaoEImagem() throws Exception {
        Cookie session = newSession();
        mvc.perform(multipart("/api/v1/products")
                        .file(new MockMultipartFile("photo", "pote.png", "image/png",
                                "<script>alert(1)</script>".getBytes(StandardCharsets.UTF_8)))
                        .param("name", "Máscara")
                        .param("category", "HYDRATION")
                        .cookie(session))
                .andExpect(status().isUnsupportedMediaType())
                .andExpect(jsonPath("$.code", is("UPLOAD_TYPE")));
    }

    @Test
    void validaCamposObrigatoriosComMensagensEmPortugues() throws Exception {
        Cookie session = newSession();
        mvc.perform(multipart("/api/v1/products").param("name", " ").cookie(session))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code", is("VALIDATION")))
                .andExpect(jsonPath("$.fields.name", is("Dê um nome ao produto.")))
                .andExpect(jsonPath("$.fields.category").exists());
    }

    @Test
    void naoGeraCronogramaSemProdutos() throws Exception {
        Cookie session = newSession();
        mvc.perform(put("/api/v1/routine").cookie(session)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"washDays\":[1,3,6]}"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code", is("NO_PRODUCTS")));
    }

    @Test
    void healthEstaDisponivel() throws Exception {
        mvc.perform(get("/actuator/health")).andExpect(status().isOk()).andExpect(jsonPath("$.status", is("UP")));
    }

    private Cookie newSession() throws Exception {
        MvcResult result = mvc.perform(get("/api/v1/session"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.demo", is(true)))
                .andReturn();
        Cookie cookie = result.getResponse().getCookie(SessionFilter.COOKIE);
        org.assertj.core.api.Assertions.assertThat(cookie).isNotNull();
        org.assertj.core.api.Assertions.assertThat(cookie.isHttpOnly()).isTrue();
        return new Cookie(SessionFilter.COOKIE, cookie.getValue());
    }

    private String createProduct(Cookie session, String name, String category) throws Exception {
        MvcResult result = mvc.perform(multipart("/api/v1/products")
                        .param("name", name).param("category", category).cookie(session))
                .andExpect(status().isCreated())
                .andReturn();
        return read(result).get("id").asText();
    }

    private JsonNode read(MvcResult result) throws Exception {
        return json.readTree(result.getResponse().getContentAsString(StandardCharsets.UTF_8));
    }
}

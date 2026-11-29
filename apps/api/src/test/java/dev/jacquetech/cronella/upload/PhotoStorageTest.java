package dev.jacquetech.cronella.upload;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.jacquetech.cronella.common.ApiException;
import dev.jacquetech.cronella.config.CronellaProperties;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;

class PhotoStorageTest {

    static final byte[] PNG_HEADER = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0x0D};
    static final byte[] JPEG_HEADER = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 0x10, 'J', 'F', 'I', 'F', 0, 1};
    static final byte[] WEBP_HEADER = {'R', 'I', 'F', 'F', 0x24, 0, 0, 0, 'W', 'E', 'B', 'P'};

    @TempDir
    Path tempDir;

    private PhotoStorage storage(long maxBytes) {
        return new PhotoStorage(new CronellaProperties(tempDir.toString(), maxBytes, List.of(), false, 30, "UTC"));
    }

    @Test
    void detectaTipoPelosBytesENaoPeloNome() {
        assertThat(ImageType.detect(PNG_HEADER)).contains(ImageType.PNG);
        assertThat(ImageType.detect(JPEG_HEADER)).contains(ImageType.JPEG);
        assertThat(ImageType.detect(WEBP_HEADER)).contains(ImageType.WEBP);
        assertThat(ImageType.detect("<svg onload=alert(1)>".getBytes(StandardCharsets.UTF_8))).isEmpty();
        assertThat(ImageType.detect(new byte[]{1, 2})).isEmpty();
    }

    @Test
    void gravaComNomeAleatorioDentroDaPastaDeUploads() throws Exception {
        MockMultipartFile file = new MockMultipartFile("photo", "../../etc/passwd.png", "image/png", PNG_HEADER);

        PhotoStorage.StoredPhoto stored = storage(1024).store(file);

        assertThat(stored.type()).isEqualTo(ImageType.PNG);
        assertThat(stored.key()).matches("[0-9a-f-]{36}\\.png");
        assertThat(Files.exists(tempDir.resolve(stored.key()))).isTrue();
    }

    @Test
    void recusaArquivoQueNaoEImagemMesmoComNomeEContentTypeDeImagem() {
        MockMultipartFile fake = new MockMultipartFile("photo", "pote.png", "image/png",
                "isto não é uma imagem".getBytes(StandardCharsets.UTF_8));

        assertThatThrownBy(() -> storage(1024).store(fake))
                .isInstanceOfSatisfying(ApiException.class,
                        e -> assertThat(e.status()).isEqualTo(HttpStatus.UNSUPPORTED_MEDIA_TYPE));
    }

    @Test
    void recusaArquivoAcimaDoLimite() {
        MockMultipartFile big = new MockMultipartFile("photo", "pote.png", "image/png", new byte[2048]);

        assertThatThrownBy(() -> storage(1024).store(big))
                .isInstanceOfSatisfying(ApiException.class,
                        e -> assertThat(e.status()).isEqualTo(HttpStatus.PAYLOAD_TOO_LARGE));
    }

    @Test
    void naoResolveChavesForaDoPadraoNemComTraversal() {
        PhotoStorage storage = storage(1024);
        assertThatThrownBy(() -> storage.resolve("../application.yml")).isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> storage.resolve("..%2f..%2fetc%2fpasswd")).isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> storage.resolve(null)).isInstanceOf(ApiException.class);
    }
}

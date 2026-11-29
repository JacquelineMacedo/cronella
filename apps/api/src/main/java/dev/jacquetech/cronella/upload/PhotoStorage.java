package dev.jacquetech.cronella.upload;

import dev.jacquetech.cronella.common.ApiException;
import dev.jacquetech.cronella.config.CronellaProperties;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

/**
 * Guarda as fotos dos potes num diretório privado (volume Docker), com nomes aleatórios.
 * O diretório nunca é servido diretamente: as fotos saem só pela API, filtradas pela sessão.
 */
@Component
public class PhotoStorage {

    public record StoredPhoto(String key, ImageType type) {
    }

    private static final Pattern KEY = Pattern.compile("^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(jpg|png|webp)$");
    private static final int HEADER_BYTES = 12;

    private final Path root;
    private final long maxBytes;

    public PhotoStorage(CronellaProperties properties) {
        this.root = Path.of(properties.uploadsDir()).toAbsolutePath().normalize();
        this.maxBytes = properties.maxUploadBytes();
        try {
            Files.createDirectories(root);
        } catch (IOException e) {
            throw new UncheckedIOException("Não foi possível criar o diretório de uploads", e);
        }
    }

    public StoredPhoto store(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("UPLOAD_EMPTY", "Escolha uma foto do pote.");
        }
        if (file.getSize() > maxBytes) {
            throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "UPLOAD_TOO_LARGE", "A foto deve ter no máximo 5 MB.");
        }
        ImageType type;
        try (InputStream in = file.getInputStream()) {
            type = ImageType.detect(in.readNBytes(HEADER_BYTES))
                    .orElseThrow(() -> new ApiException(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "UPLOAD_TYPE",
                            "Use uma foto em JPG, PNG ou WEBP."));
        } catch (IOException e) {
            throw ApiException.badRequest("UPLOAD_READ", "Não conseguimos ler a foto. Tente outra imagem.");
        }

        String key = UUID.randomUUID() + "." + type.extension();
        Path target = resolve(key);
        try (InputStream in = file.getInputStream()) {
            Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new UncheckedIOException("Falha ao gravar upload", e);
        }
        return new StoredPhoto(key, type);
    }

    public Path load(String key) {
        Path path = resolve(key);
        if (!Files.isRegularFile(path)) {
            throw ApiException.notFound("PHOTO_NOT_FOUND", "Foto não encontrada.");
        }
        return path;
    }

    public void delete(String key) {
        if (key == null) {
            return;
        }
        try {
            Files.deleteIfExists(resolve(key));
        } catch (IOException e) {
            throw new UncheckedIOException("Falha ao apagar upload", e);
        }
    }

    /** Aceita apenas chaves geradas por nós e garante que o caminho final fica dentro da raiz. */
    Path resolve(String key) {
        if (key == null || !KEY.matcher(key).matches()) {
            throw ApiException.notFound("PHOTO_NOT_FOUND", "Foto não encontrada.");
        }
        Path path = root.resolve(key).normalize();
        if (!path.startsWith(root)) {
            throw ApiException.notFound("PHOTO_NOT_FOUND", "Foto não encontrada.");
        }
        return path;
    }
}

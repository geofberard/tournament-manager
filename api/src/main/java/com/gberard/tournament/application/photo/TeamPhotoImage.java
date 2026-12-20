package com.gberard.tournament.application.photo;

import org.springframework.http.HttpStatus;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import javax.imageio.ImageIO;
import javax.imageio.stream.MemoryCacheImageInputStream;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Locale;
import java.util.Map;

record TeamPhotoImage(byte[] content, String extension, String contentType) {

    private static final long MAX_BYTES = 10L * 1024 * 1024;
    private static final long MAX_PIXELS = 25_000_000;
    private static final Map<String, String> EXTENSIONS = Map.of("jpeg", "jpg", "png", "png", "webp", "webp");

    static TeamPhotoImage read(MultipartFile file) {
        if (file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le fichier est vide.");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new ResponseStatusException(HttpStatus.CONTENT_TOO_LARGE, "Le fichier dépasse 10 Mio.");
        }

        try {
            byte[] content = file.getBytes();
            try (var stream = new MemoryCacheImageInputStream(new ByteArrayInputStream(content))) {
                var readers = ImageIO.getImageReaders(stream);
                if (!readers.hasNext()) {
                    throw unsupportedFormat();
                }

                var reader = readers.next();
                try {
                    String format = reader.getFormatName().toLowerCase(Locale.ROOT);
                    String extension = EXTENSIONS.get(format);
                    if (extension == null) {
                        throw unsupportedFormat();
                    }

                    reader.setInput(stream, true, true);
                    if ((long) reader.getWidth(0) * reader.getHeight(0) > MAX_PIXELS) {
                        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "L’image dépasse 25 mégapixels.");
                    }
                    var parameters = reader.getDefaultReadParam();
                    parameters.setSourceSubsampling(2, 2, 0, 0);
                    reader.read(0, parameters);

                    return new TeamPhotoImage(content, extension, "image/" + format);
                } finally {
                    reader.dispose();
                }
            }
        } catch (IOException | IllegalArgumentException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "L’image est illisible.", exception);
        }
    }

    private static ResponseStatusException unsupportedFormat() {
        return new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Formats acceptés : JPEG, PNG et WebP.");
    }
}

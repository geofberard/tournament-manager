package com.gberard.tournament.infrastructure.storage;

import com.gberard.tournament.application.photo.TeamPhotoStorage;
import com.google.cloud.storage.BlobId;
import com.google.cloud.storage.BlobInfo;
import com.google.cloud.storage.Storage;
import com.google.cloud.storage.StorageOptions;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.InputStreamSource;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.channels.Channels;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;

import static java.nio.file.StandardOpenOption.CREATE_NEW;
import static java.nio.file.StandardOpenOption.WRITE;

@Configuration(proxyBeanMethods = false)
public class TeamPhotoStorageConfiguration {

    @Bean
    @ConditionalOnProperty(name = "app.team-photos.backend", havingValue = "gcs")
    TeamPhotoStorage googleCloudPhotoStorage(@Value("${app.team-photos.bucket}") String bucket) {
        return new GoogleCloudPhotos(StorageOptions.getDefaultInstance().getService(), bucket);
    }

    private record GoogleCloudPhotos(Storage storage, String bucket) implements TeamPhotoStorage {

        @Override
        public void save(String key, byte[] content, String contentType) {
            var blob = BlobInfo.newBuilder(BlobId.of(bucket, key))
                    .setContentType(contentType)
                    .setCacheControl("no-store")
                    .build();
            storage.create(blob, content, Storage.BlobTargetOption.doesNotExist());
        }

        @Override
        public void delete(String key) {
            storage.delete(BlobId.of(bucket, key));
        }

        @Override
        public Optional<InputStreamSource> findContent(String key) {
            var blob = storage.get(BlobId.of(bucket, key));
            return Optional.ofNullable(blob)
                    .map(storedBlob -> () -> Channels.newInputStream(storedBlob.reader()));
        }
    }

    @Configuration(proxyBeanMethods = false)
    @ConditionalOnProperty(name = "app.team-photos.backend", havingValue = "local", matchIfMissing = true)
    static class LocalPhotoStorage implements TeamPhotoStorage {

        private final Path directory;

        LocalPhotoStorage(@Value("${app.team-photos.directory:${java.io.tmpdir}/tournament-manager/team-photos}") String directory) {
            this.directory = Path.of(directory).toAbsolutePath().normalize();
        }

        @Override
        public void save(String key, byte[] content, String contentType) {
            try {
                Files.createDirectories(directory);
                Files.write(directory.resolve(key), content, CREATE_NEW, WRITE);
            } catch (IOException exception) {
                throw new UncheckedIOException(exception);
            }
        }

        @Override
        public void delete(String key) {
            try {
                Files.deleteIfExists(directory.resolve(key));
            } catch (IOException exception) {
                throw new UncheckedIOException(exception);
            }
        }

        @Override
        public Optional<InputStreamSource> findContent(String key) {
            Path file = directory.resolve(key);
            if (!Files.isRegularFile(file)) {
                return Optional.empty();
            }
            return Optional.of(() -> Files.newInputStream(file));
        }
    }
}

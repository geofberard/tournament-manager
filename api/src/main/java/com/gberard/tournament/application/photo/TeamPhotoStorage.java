package com.gberard.tournament.application.photo;

import org.springframework.core.io.InputStreamSource;

import java.util.Optional;

public interface TeamPhotoStorage {

    void save(String key, byte[] content, String contentType);

    void delete(String key);

    Optional<InputStreamSource> findContent(String key);
}

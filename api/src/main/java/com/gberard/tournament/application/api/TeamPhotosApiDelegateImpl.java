package com.gberard.tournament.application.api;

import com.gberard.tournament.application.photo.TeamPhotoService;
import com.gberard.tournament.generated.api.TeamPhotosApiDelegate;
import com.gberard.tournament.generated.model.TeamPhoto;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.core.io.InputStreamResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;
import java.util.List;

@Service
public class TeamPhotosApiDelegateImpl implements TeamPhotosApiDelegate {

    private final TeamPhotoService photos;
    private final HttpServletRequest request;

    public TeamPhotosApiDelegateImpl(TeamPhotoService photos, HttpServletRequest request) {
        this.photos = photos;
        this.request = request;
    }

    @Override
    public ResponseEntity<List<TeamPhoto>> listTeamPhotos() {
        return ResponseEntity.ok(photos.list());
    }

    @Override
    public ResponseEntity<List<TeamPhoto>> listPhotosForTeam(String teamId) {
        return ResponseEntity.ok(photos.listForTeam(teamId));
    }

    @Override
    public ResponseEntity<TeamPhoto> getTeamPhoto(String teamId, String photoId) {
        return ResponseEntity.ok(photos.get(teamId, photoId));
    }

    @Override
    public ResponseEntity<Resource> downloadTeamPhoto(String photoId) {
        return photoResponse(photos.download(photoId));
    }

    @Override
    public ResponseEntity<Resource> previewUploadedTeamPhoto(String teamId, String xTeamPhotoId) {
        return photoResponse(photos.preview(teamId, xTeamPhotoId));
    }

    private ResponseEntity<Resource> photoResponse(TeamPhotoService.PhotoFile file) {
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(file.contentType()))
                .contentLength(file.sizeBytes())
                .cacheControl(CacheControl.noStore())
                .body(new InputStreamResource(file.content()));
    }

    @Override
    public ResponseEntity<TeamPhoto> uploadTeamPhoto(String xTeamId, MultipartFile file) {
        try {
            if (request.getParts().size() != 1) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Envoyez un seul fichier.");
            }
        } catch (IOException | ServletException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le formulaire est illisible.", exception);
        }

        var photo = photos.add(xTeamId, file);
        var location = UriComponentsBuilder.fromPath("/api/teams/{teamId}/photos/{photoId}")
                .encode().buildAndExpand(photo.getTeamId(), photo.getId()).toUri();
        return ResponseEntity.created(location).body(photo);
    }

    @Override
    public ResponseEntity<Void> deleteTeamPhoto(String photoId, String xTeamId) {
        photos.delete(xTeamId, photoId);
        return ResponseEntity.noContent().build();
    }
}

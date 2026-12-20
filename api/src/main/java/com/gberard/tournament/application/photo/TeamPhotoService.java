package com.gberard.tournament.application.photo;

import com.gberard.tournament.domain.exception.TeamInUseException;
import com.gberard.tournament.generated.model.TeamPhoto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.InputStreamSource;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

@Service
public class TeamPhotoService {

    private static final Logger LOGGER = LoggerFactory.getLogger(TeamPhotoService.class);
    private static final String PHOTOS_WITH_TEAM_NAME = """
            SELECT p.*, t.name AS team_name
            FROM team_photos p
            JOIN teams t ON t.id = p.team_id
            """;

    private final JdbcClient jdbc;
    private final TeamPhotoStorage storage;

    public TeamPhotoService(JdbcClient jdbc, TeamPhotoStorage storage) {
        this.jdbc = jdbc;
        this.storage = storage;
    }

    public List<TeamPhoto> list() {
        return jdbc.sql(PHOTOS_WITH_TEAM_NAME + "ORDER BY p.created_at DESC, p.id")
                .query(Photo.class)
                .list()
                .stream().map(this::toApi).toList();
    }

    public List<TeamPhoto> listForTeam(String teamId) {
        requireTeam(teamId, false);
        return jdbc.sql(PHOTOS_WITH_TEAM_NAME + "WHERE p.team_id = :teamId ORDER BY p.created_at DESC, p.id")
                .param("teamId", teamId)
                .query(Photo.class)
                .list()
                .stream().map(this::toApi).toList();
    }

    public TeamPhoto get(String teamId, String photoId) {
        return toApi(findPhotoForTeam(teamId, photoId));
    }

    public PhotoFile preview(String teamId, String photoId) {
        return openFile(findPhotoForTeam(teamId, photoId));
    }

    public PhotoFile download(String photoId) {
        return openFile(findPhoto(photoId));
    }

    private Photo findPhotoForTeam(String teamId, String photoId) {
        var photo = findPhoto(photoId);
        if (!photo.teamId().equals(teamId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Photo introuvable pour cette équipe.");
        }
        return photo;
    }

    private PhotoFile openFile(Photo photo) {
        var content = storage.findContent(photo.storageKey())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Fichier de la photo introuvable."));
        return new PhotoFile(content, photo.contentType(), photo.sizeBytes());
    }

    @Transactional
    public TeamPhoto add(String teamId, MultipartFile file) {
        String teamName = requireTeam(teamId, true);
        var image = TeamPhotoImage.read(file);
        String id = UUID.randomUUID().toString();
        var photo = new Photo(id, teamId, teamName, id + "." + image.extension(), image.contentType(),
                image.content().length, OffsetDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS));

        jdbc.sql("""
                INSERT INTO team_photos (id, team_id, storage_key, content_type, size_bytes, created_at)
                VALUES (:id, :teamId, :storageKey, :contentType, :sizeBytes, :createdAt)
                """).paramSource(photo).update();

        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status == STATUS_ROLLED_BACK) {
                    try {
                        storage.delete(photo.storageKey());
                    } catch (RuntimeException exception) {
                        LOGGER.error("Unable to clean up rolled-back team photo {}", photo.id(), exception);
                    }
                }
            }
        });
        storage.save(photo.storageKey(), image.content(), photo.contentType());
        return toApi(photo);
    }

    @Transactional
    public void delete(String teamId, String photoId) {
        requireTeam(teamId, true);
        var photo = findPhoto(photoId);
        if (!photo.teamId().equals(teamId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cette photo appartient à une autre équipe.");
        }
        jdbc.sql("DELETE FROM team_photos WHERE id = :id")
                .param("id", photo.id())
                .update();
        storage.delete(photo.storageKey());
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void checkTeamDeletion(String teamId) {
        requireTeam(teamId, true);
        if (hasPhoto(teamId)) {
            throw new TeamInUseException(teamId, "Supprimez les photos avant de supprimer l’équipe.");
        }
    }

    private boolean hasPhoto(String teamId) {
        return jdbc.sql("SELECT EXISTS (SELECT 1 FROM team_photos WHERE team_id = :teamId)")
                .param("teamId", teamId)
                .query(Boolean.class)
                .single();
    }

    private String requireTeam(String teamId, boolean lock) {
        if (teamId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "L’identifiant de l’équipe est requis.");
        }
        String sql = "SELECT name FROM teams WHERE id = :teamId";
        return jdbc.sql(lock ? sql + " FOR UPDATE" : sql)
                .param("teamId", teamId)
                .query(String.class)
                .optional()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown team " + teamId));
    }

    private Photo findPhoto(String photoId) {
        return jdbc.sql(PHOTOS_WITH_TEAM_NAME + "WHERE p.id = :id")
                .param("id", photoId)
                .query(Photo.class)
                .optional()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown team photo " + photoId));
    }

    private TeamPhoto toApi(Photo photo) {
        return new TeamPhoto(photo.id(), photo.teamId(), photo.teamName(), "/api/team-photos/" + photo.id() + "/file",
                photo.contentType(), photo.sizeBytes(), photo.createdAt());
    }

    public record PhotoFile(InputStreamSource content, String contentType, long sizeBytes) {
    }

    private record Photo(String id, String teamId, String teamName, String storageKey, String contentType,
                         long sizeBytes, OffsetDateTime createdAt) {
    }
}

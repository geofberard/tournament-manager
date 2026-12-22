package com.gberard.tournament.application.api;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.net.CookieManager;
import java.net.CookiePolicy;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class TeamPhotosApiIntegrationTest {

    @TempDir
    static Path photoDirectory;

    @DynamicPropertySource
    static void storageDirectory(DynamicPropertyRegistry registry) {
        registry.add("app.team-photos.directory", () -> photoDirectory.toString());
    }

    @LocalServerPort
    private int port;

    private HttpClient admin;
    private HttpClient visitor;

    @BeforeEach
    void logIn() throws Exception {
        admin = HttpClient.newBuilder().cookieHandler(new CookieManager(null, CookiePolicy.ACCEPT_ALL)).build();
        visitor = HttpClient.newHttpClient();
        var login = request("/api/admin/auth/login").header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString("""
                        {"username":"admin","password":"admin123"}
                        """)).build();
        assertEquals(200, send(admin, login).statusCode());
    }

    @Test
    void teamCanUploadSeveralPhotosAndDeleteThemIndividually() throws Exception {
        String teamId = createTeam("Aigles photos");
        String otherTeamId = createTeam("Faucons photos");
        String team = "/api/teams/" + teamId;
        String photos = "/api/team-photos";
        byte[] image = image("png");

        assertEquals(401, send(visitor, request(photos).GET().build()).statusCode());
        assertEquals(401, send(visitor, request(team + "/photos").GET().build()).statusCode());
        assertEquals("[]", send(admin, request(team + "/photos").GET().build()).body());
        assertEquals(400, send(visitor, upload(photos, null, image)).statusCode());
        assertEquals(404, send(visitor, upload(photos, "unknown-team", image)).statusCode());
        assertEquals(400, send(visitor, upload(photos, teamId, image, image)).statusCode());
        assertEquals(400, send(visitor, upload(photos, teamId, new byte[0])).statusCode());
        assertEquals(415, send(visitor, upload(photos, teamId, new byte[]{1, 2, 3})).statusCode());
        assertEquals(413, send(visitor, upload(photos, teamId, new byte[10 * 1024 * 1024 + 1])).statusCode());

        var firstUpload = visitor.sendAsync(upload(photos, teamId, image), HttpResponse.BodyHandlers.ofString());
        var secondUpload = visitor.sendAsync(upload(photos, teamId, image), HttpResponse.BodyHandlers.ofString());
        var uploaded = firstUpload.get();
        var otherUpload = secondUpload.get();
        assertEquals(201, uploaded.statusCode());
        assertEquals(201, otherUpload.statusCode());

        String photoId = JsonPath.read(uploaded.body(), "$.id");
        String secondPhotoId = JsonPath.read(otherUpload.body(), "$.id");
        String url = JsonPath.read(uploaded.body(), "$.url");
        assertEquals(teamId, JsonPath.read(uploaded.body(), "$.teamId"));
        assertEquals("Aigles photos", JsonPath.read(uploaded.body(), "$.teamName"));
        assertEquals("image/png", JsonPath.read(uploaded.body(), "$.contentType"));
        String photoPath = team + "/photos/" + photoId;
        assertEquals(photoPath, uploaded.headers().firstValue("Location").orElseThrow());
        assertEquals(photos + "/" + photoId + "/file", url);
        assertEquals(401, send(visitor, request(photoPath).GET().build()).statusCode());
        assertEquals(401, send(visitor, request(url).GET().build()).statusCode());
        assertEquals(401, send(visitor, request(url).method("HEAD", HttpRequest.BodyPublishers.noBody()).build()).statusCode());
        assertEquals(photoId, JsonPath.read(send(admin, request(photoPath).GET().build()).body(), "$.id"));
        List<String> teamPhotoIds = JsonPath.read(send(admin, request(team + "/photos").GET().build()).body(), "$[*].id");
        assertEquals(2, teamPhotoIds.size());
        assertEquals(Set.of(photoId, secondPhotoId), Set.copyOf(teamPhotoIds));
        List<String> allPhotos = JsonPath.read(send(admin, request(photos).GET().build()).body(), "$[*].id");
        assertEquals(1, allPhotos.stream().filter(photoId::equals).count());

        var file = admin.send(request(url).GET().build(), HttpResponse.BodyHandlers.ofByteArray());
        assertEquals(200, file.statusCode());
        assertEquals("image/png", file.headers().firstValue("Content-Type").orElseThrow());
        assertEquals("no-store", file.headers().firstValue("Cache-Control").orElseThrow());
        assertArrayEquals(image, file.body());

        String previewPath = team + "/photo-preview";
        assertEquals(400, send(visitor, request(previewPath).GET().build()).statusCode());
        assertEquals(404, send(visitor, preview(previewPath, "unknown-photo")).statusCode());
        assertEquals(404, send(visitor, preview("/api/teams/" + otherTeamId + "/photo-preview", photoId)).statusCode());
        var preview = visitor.send(preview(previewPath, photoId), HttpResponse.BodyHandlers.ofByteArray());
        assertEquals(200, preview.statusCode());
        assertEquals("image/png", preview.headers().firstValue("Content-Type").orElseThrow());
        assertEquals("no-store", preview.headers().firstValue("Cache-Control").orElseThrow());
        assertArrayEquals(image, preview.body());

        assertEquals(404, send(admin, request("/api/team-photo-files/" + photoId + ".png").GET().build()).statusCode());
        assertEquals(404, send(admin, request("/api/teams/" + otherTeamId + "/photos/" + photoId).GET().build()).statusCode());
        assertEquals(409, send(admin, request(team).DELETE().build()).statusCode());

        String deletePath = photos + "/" + photoId;
        assertEquals(400, send(visitor, request(deletePath).DELETE().build()).statusCode());
        assertEquals(403, deletePhoto(deletePath, otherTeamId));
        assertEquals(200, send(admin, request(url).GET().build()).statusCode());
        assertEquals(204, deletePhoto(deletePath, teamId));
        assertEquals(404, deletePhoto(deletePath, teamId));
        assertEquals(404, send(admin, request(photoPath).GET().build()).statusCode());
        assertEquals(404, send(admin, request(url).GET().build()).statusCode());
        assertEquals(404, send(visitor, preview(previewPath, photoId)).statusCode());
        assertEquals(200, send(visitor, preview(previewPath, secondPhotoId)).statusCode());
        assertEquals(List.of(secondPhotoId), JsonPath.read(send(admin, request(team + "/photos").GET().build()).body(), "$[*].id"));
        assertEquals(409, send(admin, request(team).DELETE().build()).statusCode());
        assertEquals(204, deletePhoto(photos + "/" + secondPhotoId, teamId));
        assertEquals(204, send(admin, request(team).DELETE().build()).statusCode());
    }

    @Test
    void photoUsesTheCurrentTeamNameFromTheDatabase() throws Exception {
        String teamId = createTeam("Hiboux photos");
        String team = "/api/teams/" + teamId;
        var uploaded = send(visitor, upload("/api/team-photos", teamId, image("jpeg")));
        assertEquals(201, uploaded.statusCode());
        assertEquals("image/jpeg", JsonPath.read(uploaded.body(), "$.contentType"));
        String photoId = JsonPath.read(uploaded.body(), "$.id");
        String path = uploaded.headers().firstValue("Location").orElseThrow();

        var rename = request(team).header("Content-Type", "application/json")
                .PUT(HttpRequest.BodyPublishers.ofString("{\"name\":\"Panthères photos\"}")).build();
        assertEquals(200, send(admin, rename).statusCode());
        var renamedPhoto = send(admin, request(path).GET().build());
        assertEquals(200, renamedPhoto.statusCode());
        assertEquals("Panthères photos", JsonPath.read(renamedPhoto.body(), "$.teamName"));

        assertEquals(204, deletePhoto("/api/team-photos/" + photoId, teamId));
        assertEquals(204, send(admin, request(team).DELETE().build()).statusCode());
    }

    @Test
    void shouldReturnSpecificConflictWhenDeletingATeamWithPhotos() throws Exception {
        // GIVEN
        String teamId = createTeam("Équipe avec photo");
        var uploaded = send(visitor, upload("/api/team-photos", teamId, image("jpeg")));
        assertEquals(201, uploaded.statusCode());
        String photoId = JsonPath.read(uploaded.body(), "$.id");
        var deleteTeam = request("/api/teams/" + teamId).DELETE().build();

        // WHEN
        var response = send(admin, deleteTeam);

        // THEN
        assertEquals(409, response.statusCode());
        assertEquals("TEAM_HAS_PHOTOS", JsonPath.read(response.body(), "$.code"));
        assertEquals(204, deletePhoto("/api/team-photos/" + photoId, teamId));
        assertEquals(204, send(admin, deleteTeam).statusCode());
    }

    private String createTeam(String name) throws Exception {
        var created = send(admin, request("/api/teams").header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString("{\"name\":\"" + name + "\"}")).build());
        assertEquals(201, created.statusCode());
        return JsonPath.read(created.body(), "$.id");
    }

    private int deletePhoto(String path, String teamId) throws Exception {
        return send(visitor, request(path).header("X-Team-Id", teamId).DELETE().build()).statusCode();
    }

    private HttpRequest upload(String path, String teamId, byte[]... images) throws Exception {
        var body = new ByteArrayOutputStream();
        for (byte[] image : images) {
            body.write(("--photos\r\nContent-Disposition: form-data; name=\"file\"; filename=\"photo.png\"\r\n"
                    + "Content-Type: image/png\r\n\r\n").getBytes(StandardCharsets.UTF_8));
            body.write(image);
            body.write("\r\n".getBytes(StandardCharsets.UTF_8));
        }
        body.write("--photos--\r\n".getBytes(StandardCharsets.UTF_8));
        var request = request(path).header("Content-Type", "multipart/form-data; boundary=photos");
        if (teamId != null) {
            request.header("X-Team-Id", teamId);
        }
        return request.POST(HttpRequest.BodyPublishers.ofByteArray(body.toByteArray())).build();
    }

    private HttpRequest preview(String path, String photoId) {
        return request(path).header("X-Team-Photo-Id", photoId).GET().build();
    }

    private HttpRequest.Builder request(String path) {
        return HttpRequest.newBuilder(URI.create("http://localhost:" + port + path));
    }

    private static HttpResponse<String> send(HttpClient client, HttpRequest request) throws Exception {
        return client.send(request, HttpResponse.BodyHandlers.ofString());
    }

    private static byte[] image(String format) throws Exception {
        var data = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(2, 2, BufferedImage.TYPE_INT_RGB), format, data);
        return data.toByteArray();
    }
}

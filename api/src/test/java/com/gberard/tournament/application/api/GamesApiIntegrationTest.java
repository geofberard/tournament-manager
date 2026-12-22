package com.gberard.tournament.application.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

import java.net.CookieManager;
import java.net.CookiePolicy;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.Executors;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class GamesApiIntegrationTest {

    @LocalServerPort
    private int port;

    private final ObjectMapper objectMapper = new ObjectMapper();

    private HttpClient httpClient;

    @BeforeEach
    void setUp() throws Exception {
        httpClient = HttpClient.newBuilder()
                .cookieHandler(new CookieManager(null, CookiePolicy.ACCEPT_ALL))
                .build();

        HttpResponse<String> loginResponse = send(
                "/api/admin/auth/login",
                "POST",
                """
                {
                  "username": "admin",
                  "password": "admin123"
                }
                """
        );

        assertEquals(200, loginResponse.statusCode());
    }

    @Test
    void shouldCreateAPoolWithItsCompleteScheduleAndRejectDuplicateCreation() throws Exception {
        // GIVEN
        String parentId = createPoolPhase();
        String requestBody = """
                {
                  "parentPhaseId": "%s",
                  "name": "  Poule A  ",
                  "startTime": "2026-06-20T09:00:00Z",
                  "gameDurationMinutes": 12,
                  "breakDurationMinutes": 3,
                  "court": "Terrain integration",
                  "teamIds": ["team_1", "team_2", "team_3"],
                  "assignReferees": true
                }
                """.formatted(parentId);

        // WHEN
        HttpResponse<String> response = send("/api/games/batch/pool", "POST", requestBody);

        // THEN
        assertEquals(201, response.statusCode());
        JsonNode games = objectMapper.readTree(response.body());
        assertEquals(3, games.size());
        String poolId = games.get(0).path("phase").path("id").asText();
        assertEquals(
                Set.of(
                        "2026-06-20T09:00:00Z",
                        "2026-06-20T09:15:00Z",
                        "2026-06-20T09:30:00Z"
                ),
                gameTimes(games)
        );
        games.forEach(game -> {
            assertEquals(poolId, game.path("phase").path("id").asText());
            assertEquals(parentId, game.path("phase").path("parentId").asText());
            assertEquals("Poule A", game.path("phase").path("name").asText());
            assertEquals("POOL", game.path("phase").path("type").asText());
            assertEquals("phase_poules", game.path("phasePath").path(0).path("id").asText());
            assertEquals(parentId, game.path("phasePath").path(1).path("id").asText());
            assertEquals(poolId, game.path("phasePath").path(2).path("id").asText());
            assertEquals("Terrain integration", game.path("court").asText());
            assertFalse(game.path("referee").isNull());
            assertFalse(contestantIds(game).contains(game.path("referee").path("id").asText()));
        });

        HttpResponse<String> duplicateResponse = send("/api/games/batch/pool", "POST", requestBody);
        assertEquals(400, duplicateResponse.statusCode());
        assertEquals(1, countChildPhases(parentId));
    }

    @Test
    void shouldLeaveNoChildPhaseWhenAPoolReferencesAnUnknownTeam() throws Exception {
        // GIVEN
        String parentId = createPoolPhase();
        String body = """
                {
                  "parentPhaseId": "%s",
                  "name": "Poule A",
                  "court": "Terrain integration",
                  "teamIds": ["team_1", "unknown"],
                  "assignReferees": false
                }
                """.formatted(parentId);

        // WHEN
        var response = send("/api/games/batch/pool", "POST", body);

        // THEN
        assertEquals(404, response.statusCode());
        assertEquals(0, countChildPhases(parentId));
    }

    @Test
    void shouldCreateGamesOnlyOnceWhenTwoRequestsTargetTheSamePool() throws Exception {
        // GIVEN
        String parentId = createPoolPhase();
        String body = """
                {
                  "parentPhaseId": "%s",
                  "name": "Poule A",
                  "court": "Terrain integration",
                  "teamIds": ["team_1", "team_2", "team_3"],
                  "assignReferees": false
                }
                """.formatted(parentId);

        // WHEN
        HttpResponse<String> firstResponse;
        HttpResponse<String> secondResponse;
        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            var first = executor.submit(() -> send("/api/games/batch/pool", "POST", body));
            var second = executor.submit(() -> send("/api/games/batch/pool", "POST", body));
            firstResponse = first.get();
            secondResponse = second.get();
        }

        // THEN
        assertEquals(Set.of(201, 400), new HashSet<>(List.of(firstResponse.statusCode(), secondResponse.statusCode())));
        var created = firstResponse.statusCode() == 201 ? firstResponse : secondResponse;
        assertEquals(3, objectMapper.readTree(created.body()).size());
        assertEquals(1, countChildPhases(parentId));
    }

    @Test
    void shouldReturnGamesInTheNewChildPools() throws Exception {
        // GIVEN
        String parentId = createPoolPhase();
        String body = multiPoolRequest(parentId).toString();

        // WHEN
        HttpResponse<String> response = send("/api/games/batch/pools", "POST", body);

        // THEN
        assertEquals(201, response.statusCode(), response.body());
        JsonNode games = objectMapper.readTree(response.body());
        assertEquals(6, games.size());
        assertPoolGame(games.get(0), parentId, "Poule A", "Terrain 1");
        assertPoolGame(games.get(3), parentId, "Poule B", "Terrain 2");
        assertEquals(2, countChildPhases(parentId));
    }

    @Test
    void shouldReturnBadRequestForAStartTimeAlone() throws Exception {
        // GIVEN
        String parentId = createPoolPhase();
        var request = multiPoolRequest(parentId);
        request.remove(Set.of("gameDurationMinutes", "breakDurationMinutes"));

        // WHEN
        HttpResponse<String> response = send("/api/games/batch/pools", "POST", request.toString());

        // THEN
        assertEquals(400, response.statusCode(), response.body());
        assertEquals(0, countChildPhases(parentId));
    }

    @Test
    void shouldReturnNotFoundForAnUnknownTeam() throws Exception {
        // GIVEN
        String parentId = createPoolPhase();
        var request = multiPoolRequest(parentId);
        request.withArray("teamIds").set(5, objectMapper.getNodeFactory().textNode("unknown-team"));

        // WHEN
        HttpResponse<String> response = send("/api/games/batch/pools", "POST", request.toString());

        // THEN
        assertEquals(404, response.statusCode(), response.body());
        assertEquals(0, countChildPhases(parentId));
    }

    @Test
    void shouldRejectDuplicateTeamIdsInTheJsonRequest() throws Exception {
        // GIVEN
        String parentId = createPoolPhase();
        var request = multiPoolRequest(parentId);
        request.withArray("teamIds").add("team_1");

        // WHEN
        HttpResponse<String> response = send("/api/games/batch/pools", "POST", request.toString());

        // THEN
        assertEquals(400, response.statusCode(), response.body());
        assertEquals(0, countChildPhases(parentId));
    }

    @Test
    void shouldRequireAdminAuthenticationToCreatePoolBatches() throws Exception {
        // GIVEN
        String parentId = createPoolPhase();
        String body = multiPoolRequest(parentId).toString();

        // WHEN
        HttpResponse<String> response;
        try (HttpClient anonymousClient = HttpClient.newHttpClient()) {
            response = send(anonymousClient, "/api/games/batch/pools", "POST", body);
        }

        // THEN
        assertEquals(401, response.statusCode());
        assertEquals(0, countChildPhases(parentId));
    }

    @Test
    void shouldCreateAConcurrentPoolBatchOnlyOnce() throws Exception {
        // GIVEN
        String parentId = createPoolPhase();
        var request = multiPoolRequest(parentId);
        request.remove(Set.of("startTime", "gameDurationMinutes", "breakDurationMinutes"));
        request.put("assignReferees", false);
        String body = request.toString();

        // WHEN
        HttpResponse<String> firstResponse;
        HttpResponse<String> secondResponse;
        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            var first = executor.submit(() -> send("/api/games/batch/pools", "POST", body));
            var second = executor.submit(() -> send("/api/games/batch/pools", "POST", body));
            firstResponse = first.get();
            secondResponse = second.get();
        }

        // THEN
        assertEquals(Set.of(201, 400), new HashSet<>(List.of(firstResponse.statusCode(), secondResponse.statusCode())));
        var created = firstResponse.statusCode() == 201 ? firstResponse : secondResponse;
        JsonNode games = objectMapper.readTree(created.body());
        assertEquals(6, games.size());
        games.forEach(game -> {
            assertTrue(game.path("time").isNull() || game.path("time").isMissingNode());
            assertTrue(game.path("referee").isNull() || game.path("referee").isMissingNode());
        });
        assertEquals(2, countChildPhases(parentId));
    }

    private void assertPoolGame(JsonNode game, String parentId, String name, String court) {
        JsonNode phase = game.path("phase");
        assertEquals(parentId, phase.path("parentId").asText());
        assertEquals("POOL", phase.path("type").asText());
        assertEquals(name, phase.path("name").asText());
        assertEquals(court, game.path("court").asText());
        assertEquals("2026-06-20T09:00:00Z", game.path("time").asText());
    }

    private ObjectNode multiPoolRequest(String parentId) throws Exception {
        return (ObjectNode) objectMapper.readTree("""
                {
                  "parentPhaseId": "%s",
                  "startTime": "2026-06-20T11:00:00+02:00",
                  "gameDurationMinutes": 12,
                  "breakDurationMinutes": 3,
                  "teamIds": ["team_4", "team_1", "team_6", "team_2", "team_5", "team_3"],
                  "randomizeTeams": false,
                  "teamsPerPool": 3,
                  "assignReferees": true,
                  "pools": [
                    {"name": "Poule A", "court": "Terrain 1"},
                    {"name": "Poule B", "court": "Terrain 2"}
                  ]
                }
                """.formatted(parentId));
    }

    private int countChildPhases(String parentId) throws Exception {
        HttpResponse<String> response = send("/api/phases", "GET", null);
        assertEquals(200, response.statusCode(), response.body());
        int count = 0;
        for (JsonNode phase : objectMapper.readTree(response.body())) {
            if (parentId.equals(phase.path("parentId").asText())) {
                count++;
            }
        }
        return count;
    }

    private String createPoolPhase() throws Exception {
        HttpResponse<String> response = send(
                "/api/phases",
                "POST",
                """
                {
                  "parentId": "phase_poules",
                  "name": "Poule integration",
                  "order": 99,
                  "type": "POOL"
                }
                """
        );

        assertEquals(201, response.statusCode());
        return objectMapper.readTree(response.body()).path("id").asText();
    }

    private Set<String> gameTimes(JsonNode games) {
        Set<String> times = new HashSet<>();
        games.forEach(game -> times.add(game.path("time").asText()));
        return times;
    }

    private Set<String> contestantIds(JsonNode game) {
        Set<String> ids = new HashSet<>();
        game.path("contestants").forEach(contestant -> ids.add(contestant.path("id").asText()));
        return ids;
    }

    private HttpResponse<String> send(String path, String method, String body) throws Exception {
        return send(httpClient, path, method, body);
    }

    private HttpResponse<String> send(HttpClient client, String path, String method, String body) throws Exception {
        HttpRequest.Builder requestBuilder = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + port + path))
                .header(HttpHeaders.ACCEPT, MediaType.APPLICATION_JSON_VALUE);

        if (body == null) {
            requestBuilder.method(method, HttpRequest.BodyPublishers.noBody());
        } else {
            requestBuilder
                    .header(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                    .method(method, HttpRequest.BodyPublishers.ofString(body));
        }

        return client.send(requestBuilder.build(), HttpResponse.BodyHandlers.ofString());
    }
}

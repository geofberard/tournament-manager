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

    @Test
    void shouldPersistMixedAndOutcomeOnlyContestantsAndBlockScoringUntilTeamsAreKnown() throws Exception {
        // GIVEN
        JsonNode game = createSingleGame("""
                "contestants": [{"rule":{"sourceGameId":"game_25","outcome":"WINNER"}}, {"teamId":"team_2"}]
                """);
        String path = "/api/games/" + game.path("id").asText();

        // WHEN
        JsonNode persisted = objectMapper.readTree(send(path, "GET", null).body());
        HttpResponse<String> score = send(path + "/score", "PUT",
                """
                {"pointsByTeam":{"team_1":21,"team_2":18}}
                """);
        HttpResponse<String> edit = send(path, "PUT", """
                {"phaseId":"phase_5_finale","court":"Terrain modifié","contestants":[
                  {"rule":{"sourceGameId":"game_25","outcome":"WINNER"}},{"teamId":"team_2"}]}
                """);

        // THEN
        assertEquals(Set.of("team_2"), contestantIds(persisted));
        JsonNode slots = persisted.path("contestants");
        assertEquals("WINNER", slots.get(0).path("rule").path("outcome").asText());
        assertEquals("game_25", slots.get(0).path("rule").path("sourceGameId").asText());
        assertEquals("team_2", slots.get(1).path("team").path("id").asText());
        assertEquals(409, score.statusCode());
        assertEquals("GAME_CONTESTANTS_PENDING", objectMapper.readTree(score.body()).path("code").asText());
        assertEquals(200, edit.statusCode(), edit.body());
        assertEquals(slots, objectMapper.readTree(edit.body()).path("contestants"));

        // Replace the known team with a second rule, independently of the first slot.
        HttpResponse<String> withTwoRules = send(path, "PUT", """
                {"phaseId":"phase_5_finale","court":"Terrain modifié","contestants":[
                  {"rule":{"sourceGameId":"game_25","outcome":"WINNER"}},
                  {"rule":{"sourceGameId":"game_26","outcome":"LOSER"}}]}
                """);
        assertEquals(200, withTwoRules.statusCode(), withTwoRules.body());
        JsonNode loaded = objectMapper.readTree(send(path, "GET", null).body());
        assertEquals("scheduled", loaded.path("status").asText());
        assertTrue(loaded.path("score").isNull() || loaded.path("score").isMissingNode());
        assertEquals(2, loaded.path("contestants").size());
        assertEquals("WINNER", loaded.path("contestants").get(0).path("rule").path("outcome").asText());
        assertEquals("LOSER", loaded.path("contestants").get(1).path("rule").path("outcome").asText());
        assertEquals("game_26", loaded.path("contestants").get(1).path("rule").path("sourceGameId").asText());

        HttpResponse<String> sourceDeletion = send("/api/games/game_26", "DELETE", null);
        assertEquals(409, sourceDeletion.statusCode());
        assertEquals("GAME_IN_USE", objectMapper.readTree(sourceDeletion.body()).path("code").asText());
        assertEquals(204, send(path, "DELETE", null).statusCode());
    }

    @Test
    void shouldRejectAnEmptySlot() throws Exception {
        var response = send("/api/games", "POST", """
                {"phaseId":"phase_5_finale","court":"Central","contestants":[{},{"teamId":"team_2"}]}
                """);

        assertEquals(400, response.statusCode());
        assertEquals("INVALID_CONTESTANTS", objectMapper.readTree(response.body()).path("code").asText());
    }

    @Test
    void shouldRejectMissingSourcesAndCyclesInGameContestants() throws Exception {
        // GIVEN
        JsonNode source = createSingleGame("""
                "contestants":[{"teamId":"team_1"},{"teamId":"team_2"}]
                """);
        String sourceId = source.path("id").asText();
        JsonNode dependent = createSingleGame("""
                "contestants":[{"teamId":"team_3"},{"rule":{"sourceGameId":"%s","outcome":"LOSER"}}]
                """.formatted(sourceId));
        String sourcePath = "/api/games/" + sourceId;

        // WHEN / THEN
        for (String invalidSource : List.of(sourceId, dependent.path("id").asText(), "missing_source")) {
            HttpResponse<String> result = send(sourcePath, "PUT", """
                    {"phaseId":"phase_5_finale","court":"Terrain initial","contestants":[
                      {"teamId":"team_1"},{"rule":{"sourceGameId":"%s","outcome":"WINNER"}}]}
                    """.formatted(invalidSource));
            boolean missing = invalidSource.equals("missing_source");
            assertEquals(missing ? 404 : 400, result.statusCode(), result.body());
            assertEquals(missing ? "SOURCE_GAME_NOT_FOUND" : "GAME_DEPENDENCY_CYCLE",
                    objectMapper.readTree(result.body()).path("code").asText());
        }

        // After removing the dependent game its source can be deleted.
        assertEquals(204, send("/api/games/" + dependent.path("id").asText(), "DELETE", null).statusCode());
        assertEquals(204, send(sourcePath, "DELETE", null).statusCode());
    }

    @Test
    void shouldRejectScoresForOtherTeams() throws Exception {
        // GIVEN
        JsonNode game = createSingleGame("""
                "contestants":[{"teamId":"team_1"},{"teamId":"team_2"}]
                """);
        String path = "/api/games/" + game.path("id").asText();

        // WHEN
        var result = send(path + "/score", "PUT", """
                {"pointsByTeam":{"team_1":21,"team_3":18}}
                """);

        // THEN
        assertEquals(400, result.statusCode());
        assertEquals("INVALID_GAME_SCORE", objectMapper.readTree(result.body()).path("code").asText());
        assertEquals(204, send(path, "DELETE", null).statusCode());
    }

    @Test
    void shouldUpdateDependentContestantsAfterScoresAndSourceEdits() throws Exception {
        // GIVEN
        String sourceId = createSingleGame("""
                "contestants":[{"teamId":"team_1"},{"teamId":"team_2"}]
                """).path("id").asText();
        String dependentId = createSingleGame("""
                "contestants":[{"rule":{"sourceGameId":"%s","outcome":"WINNER"}},{"teamId":"team_3"}]
                """.formatted(sourceId)).path("id").asText();
        String nextId = createSingleGame("""
                "contestants":[{"rule":{"sourceGameId":"%s","outcome":"LOSER"}},{"teamId":"team_4"}]
                """.formatted(dependentId)).path("id").asText();
        String sourcePath = "/api/games/" + sourceId;
        String dependentPath = "/api/games/" + dependentId;
        String nextPath = "/api/games/" + nextId;

        // WHEN / THEN: score entry resolves the winner, then the loser of the next game.
        assertEquals(200, send(sourcePath + "/score", "PUT", """
                {"pointsByTeam":{"team_1":21,"team_2":18}}
                """).statusCode());
        assertEquals("team_1", objectMapper.readTree(send(dependentPath, "GET", null).body())
                .path("contestants").get(0).path("team").path("id").asText());
        assertEquals(200, send(dependentPath + "/score", "PUT", """
                {"pointsByTeam":{"team_1":21,"team_3":18}}
                """).statusCode());
        assertEquals("team_3", objectMapper.readTree(send(nextPath, "GET", null).body())
                .path("contestants").get(0).path("team").path("id").asText());

        // Correcting the source result invalidates the dependent score and its descendants.
        assertEquals(200, send(sourcePath + "/score", "PUT", """
                {"pointsByTeam":{"team_1":18,"team_2":21}}
                """).statusCode());
        JsonNode dependent = objectMapper.readTree(send(dependentPath, "GET", null).body());
        assertEquals("team_2", dependent.path("contestants").get(0).path("team").path("id").asText());
        assertEquals("scheduled", dependent.path("status").asText());
        assertTrue(dependent.path("score").isMissingNode() || dependent.path("score").isNull());
        assertTrue(objectMapper.readTree(send(nextPath, "GET", null).body())
                .path("contestants").get(0).path("team").isNull());

        // Editing the source contestants also recalculates its dependents.
        assertEquals(200, send(sourcePath, "PUT", """
                {"phaseId":"phase_5_finale","court":"Terrain initial","contestants":[
                  {"teamId":"team_1"},{"teamId":"team_4"}]}
                """).statusCode());
        assertTrue(objectMapper.readTree(send(dependentPath, "GET", null).body())
                .path("contestants").get(0).path("team").isNull());

        assertEquals(200, send(sourcePath + "/score", "PUT", """
                {"pointsByTeam":{"team_1":18,"team_4":21}}
                """).statusCode());
        assertEquals("team_4", objectMapper.readTree(send(dependentPath, "GET", null).body())
                .path("contestants").get(0).path("team").path("id").asText());
        assertEquals(204, send(sourcePath + "/score", "DELETE", null).statusCode());
        assertTrue(objectMapper.readTree(send(dependentPath, "GET", null).body())
                .path("contestants").get(0).path("team").isNull());

        assertEquals(204, send(nextPath, "DELETE", null).statusCode());
        assertEquals(204, send(dependentPath, "DELETE", null).statusCode());
        assertEquals(204, send(sourcePath, "DELETE", null).statusCode());
    }

    @Test
    void shouldStoreScoresByTeamAcrossContestantReordering() throws Exception {
        // GIVEN
        JsonNode created = createSingleGame("""
                "contestants":[{"teamId":"team_2"},{"teamId":"team_1"}]
                """);
        String path = "/api/games/" + created.path("id").asText();
        assertEquals(200, send(path + "/score", "PUT", """
                {"pointsByTeam":{"team_2":25,"team_1":18}}
                """).statusCode());

        // WHEN
        var edited = send(path, "PUT", """
                {"phaseId":"phase_5_finale","court":"Terrain modifié","contestants":[{"teamId":"team_1"},{"teamId":"team_2"}]}
                """);

        // THEN
        assertEquals(200, edited.statusCode(), edited.body());
        JsonNode game = objectMapper.readTree(send(path, "GET", null).body());
        assertEquals("team_1", game.path("contestants").get(0).path("team").path("id").asText());
        assertEquals(18, game.path("score").path("pointsByTeam").path("team_1").asInt());
        assertEquals(25, game.path("score").path("pointsByTeam").path("team_2").asInt());
        assertEquals(204, send(path, "DELETE", null).statusCode());
    }

    @Test
    void shouldRejectAnOccupantSuppliedWithARule() throws Exception {
        var result = send("/api/games", "POST", """
                {"phaseId":"phase_5_finale","court":"Central","contestants":[
                 {"teamId":"team_1","rule":{"sourceGameId":"game_1","outcome":"WINNER"}},
                 {"teamId":"team_2"}]}
                """);
        assertEquals(400, result.statusCode());
        assertEquals("INVALID_CONTESTANTS", objectMapper.readTree(result.body()).path("code").asText());
    }

    @Test
    void shouldCreateAndUpdateAGameWithRepeatedTeams() throws Exception {
        // GIVEN
        JsonNode game = createSingleGame("""
                "contestants":[{"teamId":"team_1"},{"teamId":"team_1"}]
                """);
        String path = "/api/games/" + game.path("id").asText();

        // WHEN
        HttpResponse<String> updated = send(path, "PUT", """
                {"phaseId":"phase_5_finale","court":"Central","contestants":[
                 {"teamId":"team_2"},{"teamId":"team_2"}]}
                """);

        // THEN
        assertEquals(200, updated.statusCode(), updated.body());
        JsonNode loaded = objectMapper.readTree(send(path, "GET", null).body());
        assertEquals(2, loaded.path("contestants").size());
        assertEquals("team_2", loaded.path("contestants").get(0).path("team").path("id").asText());
        assertEquals(loaded.path("contestants").get(0), loaded.path("contestants").get(1));
        assertEquals(204, send(path, "DELETE", null).statusCode());
    }

    @Test
    void shouldEditRepeatedRulesIndependently() throws Exception {
        // GIVEN
        JsonNode game = createSingleGame("""
                "contestants":[
                 {"rule":{"sourceGameId":"game_1","outcome":"WINNER"}},
                 {"rule":{"sourceGameId":"game_1","outcome":"WINNER"}}]
                """);
        String path = "/api/games/" + game.path("id").asText();
        // WHEN
        HttpResponse<String> updated = send(path, "PUT", """
                {"phaseId":"phase_5_finale","court":"Central","contestants":[
                 {"rule":{"sourceGameId":"game_1","outcome":"LOSER"}},
                 {"rule":{"sourceGameId":"game_1","outcome":"WINNER"}}]}
                """);

        // THEN
        assertEquals(200, updated.statusCode(), updated.body());
        JsonNode slots = objectMapper.readTree(send(path, "GET", null).body()).path("contestants");
        assertEquals("LOSER", slots.get(0).path("rule").path("outcome").asText());
        assertEquals("WINNER", slots.get(1).path("rule").path("outcome").asText());
        assertEquals("team_2", slots.get(0).path("team").path("id").asText());
        assertEquals("team_1", slots.get(1).path("team").path("id").asText());
        assertEquals(204, send(path, "DELETE", null).statusCode());
    }

    private JsonNode createSingleGame(String contestants) throws Exception {
        HttpResponse<String> response = send("/api/games", "POST", """
                {"phaseId":"phase_5_finale","court":"Terrain initial",%s}
                """.formatted(contestants));
        assertEquals(201, response.statusCode(), response.body());
        return objectMapper.readTree(response.body());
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
        game.path("contestants").forEach(contestant -> {
            if (contestant.hasNonNull("team")) ids.add(contestant.path("team").path("id").asText());
        });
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

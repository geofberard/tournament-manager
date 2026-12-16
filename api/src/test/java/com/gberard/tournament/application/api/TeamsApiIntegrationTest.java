package com.gberard.tournament.application.api;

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

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class TeamsApiIntegrationTest {

    @LocalServerPort
    private int port;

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
    void shouldRejectDeletionWhenTeamParticipatesInAGame() throws Exception {
        // WHEN
        HttpResponse<String> response = send("/api/teams/team_1", "DELETE", null);

        // THEN
        assertEquals(409, response.statusCode());
        assertTrue(response.body().contains("\"code\":\"TEAM_IN_USE\""));
        assertTrue(response.body().contains("Team team_1 is still referenced by existing games"));
    }

    @Test
    void shouldPersistCheckInAndPreserveItWhenRenaming() throws Exception {
        var created = send("/api/teams", "POST", "{\"name\":\"Aigles\"}");
        assertEquals(201, created.statusCode());
        assertTrue(created.body().contains("\"checkedIn\":false"));
        var path = "/api/teams/" + com.jayway.jsonpath.JsonPath.read(created.body(), "$.id");

        try {
            assertEquals(200, send(path, "PUT", "{\"name\":\"Aigles\",\"checkedIn\":true}").statusCode());
            assertEquals(200, send(path, "PUT", "{\"name\":\"Faucons\"}").statusCode());
            assertTrue(send(path, "GET", null).body().contains("\"checkedIn\":true"));

            assertEquals(200, send(path, "PUT", "{\"name\":\"Faucons\",\"checkedIn\":false}").statusCode());
            assertTrue(send(path, "GET", null).body().contains("\"checkedIn\":false"));
        } finally {
            send(path, "DELETE", null);
        }
    }

    private HttpResponse<String> send(String path, String method, String body) throws Exception {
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

        return httpClient.send(requestBuilder.build(), HttpResponse.BodyHandlers.ofString());
    }
}

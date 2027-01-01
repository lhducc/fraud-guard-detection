package com.fraudguard;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.JdbcTemplate;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

@Testcontainers
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class FoundationTests {
  @Container @ServiceConnection
  static final PostgreSQLContainer database = new PostgreSQLContainer("postgres:17-alpine");

  @Test
  void appliesMigrationsAndExposesOnlyHealth(
      @LocalServerPort int port, @Autowired JdbcTemplate jdbc) throws Exception {
    assertThat(
            jdbc.queryForObject(
                "select success from flyway_schema_history where version = '1'", Boolean.class))
        .isTrue();
    try (var client = HttpClient.newHttpClient()) {
      var base = "http://localhost:" + port;
      var health =
          client.send(
              HttpRequest.newBuilder(URI.create(base + "/actuator/health")).build(),
              HttpResponse.BodyHandlers.ofString());
      assertThat(health.statusCode()).isEqualTo(200);
      var body = new tools.jackson.databind.json.JsonMapper().readTree(health.body());
      assertThat(body.path("status").asString()).isEqualTo("UP");
      assertThat(body.has("components")).isFalse();
      var env =
          client.send(
              HttpRequest.newBuilder(URI.create(base + "/actuator/env")).build(),
              HttpResponse.BodyHandlers.discarding());
      assertThat(env.statusCode()).isIn(401, 403, 404);
    }
  }
}

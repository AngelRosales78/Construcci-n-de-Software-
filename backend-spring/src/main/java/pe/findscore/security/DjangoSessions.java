package pe.findscore.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import pe.findscore.api.ApiProblem;

/** Shared identity during migration: Django verifies signature, expiry, password and revocation.
 * No unverified JWT decoding, copied signing keys or cached permissions. */
@Component
public class DjangoSessions {
    private final URI profile;
    private final ObjectMapper json;
    private final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(2))
        .followRedirects(HttpClient.Redirect.NEVER).build();

    public DjangoSessions(@Value("${findscore.auth-base-url}") String base, ObjectMapper json) {
        URI uri=URI.create(base);
        if (!("http".equals(uri.getScheme()) || "https".equals(uri.getScheme())) || uri.getHost()==null
            || uri.getUserInfo()!=null || uri.getQuery()!=null || uri.getFragment()!=null || !uri.getPath().endsWith("/api/v1/")) {
            throw new IllegalArgumentException("FINDSCORE_AUTH_BASE_URL debe terminar en /api/v1/ sin credenciales ni parámetros.");
        }
        this.profile=uri.resolve("auth/profile/"); this.json=json;
    }

    public Account verify(String authorization) {
        HttpRequest request=HttpRequest.newBuilder(profile).timeout(Duration.ofSeconds(4))
            .header("Authorization", authorization).header("Accept", "application/json").GET().build();
        try {
            var response=http.send(request, HttpResponse.BodyHandlers.ofInputStream());
            byte[] body;
            try (var stream=response.body()) { body=stream.readNBytes(65_537); }
            if (body.length>65_536) throw unavailable();
            if (response.statusCode()==401 || response.statusCode()==403) {
                String code="token_not_valid";
                try { if ("token_blacklisted".equals(json.readTree(body).path("code").asText())) code="token_blacklisted"; }
                catch (IOException ignored) { /* Never return an upstream HTML error. */ }
                throw new ApiProblem(401, Map.of("detail", "La sesión no es válida. Inicia sesión nuevamente.", "code", code));
            }
            if (response.statusCode()!=200) throw unavailable();
            JsonNode user=json.readTree(body);
            if (user==null || !user.isObject() || !user.path("id").canConvertToLong() || user.path("id").asLong()<=0
                || !user.path("username").isTextual() || user.path("username").asText().isBlank()) throw unavailable();
            return new Account(user.path("id").asLong(), user.path("username").asText());
        } catch (InterruptedException error) {
            Thread.currentThread().interrupt(); throw unavailable();
        } catch (IOException error) { throw unavailable(); }
    }

    private ApiProblem unavailable() { return new ApiProblem(503, "No se pudo verificar la sesión. Inténtalo nuevamente."); }
}

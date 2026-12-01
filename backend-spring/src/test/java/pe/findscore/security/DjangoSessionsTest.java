package pe.findscore.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import pe.findscore.api.ApiProblem;
import static org.assertj.core.api.Assertions.*;

class DjangoSessionsTest {
    HttpServer server;
    DjangoSessions sessions;
    int status=200;
    String body="{\"id\":7,\"username\":\"diego\"}";
    AtomicReference<String> sent=new AtomicReference<>();
    @BeforeEach void start() throws Exception {
        server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
        server.createContext("/api/v1/auth/profile/",exchange->{
            sent.set(exchange.getRequestHeaders().getFirst("Authorization"));
            if (status==302) exchange.getResponseHeaders().add("Location","/not-allowed");
            var bytes=body.getBytes(StandardCharsets.UTF_8); exchange.sendResponseHeaders(status,bytes.length);
            try(var stream=exchange.getResponseBody()) { stream.write(bytes); }
        });
        server.start(); sessions=new DjangoSessions("http://127.0.0.1:"+server.getAddress().getPort()+"/api/v1/",new ObjectMapper());
    }
    @AfterEach void stop() { server.stop(0); }
    @Test void sharedSessionIsValidatedAndTokenIsForwardedOnlyToFixedProfile() {
        assertThat(sessions.verify("Bearer token")).isEqualTo(new Account(7,"diego"));
        assertThat(sent.get()).isEqualTo("Bearer token");
    }
    @Test void revokedSessionKeepsCodeUsedByClients() {
        status=401; body="{\"code\":\"token_blacklisted\"}";
        assertThatThrownBy(()->sessions.verify("Bearer token")).isInstanceOfSatisfying(ApiProblem.class,error->{
            assertThat(error.status()).isEqualTo(401); assertThat(error.body().get("code")).isEqualTo("token_blacklisted");
        });
    }
    @Test void invalidSessionNeverAuthenticates() {
        status=403; body="Denied";
        assertThatThrownBy(()->sessions.verify("Bearer token")).isInstanceOfSatisfying(ApiProblem.class,error->assertThat(error.status()).isEqualTo(401));
    }
    @Test void outageIsUnavailableRatherThanWrongPassword() {
        status=503; body="Unavailable";
        assertThatThrownBy(()->sessions.verify("Bearer token")).isInstanceOfSatisfying(ApiProblem.class,error->assertThat(error.status()).isEqualTo(503));
    }
    @Test void emptyOrMalformedProfilesFailClosed() {
        for (String invalid:new String[]{"","null","[]","{}","{\"id\":-1,\"username\":\"x\"}","not json"}) {
            body=invalid;
            assertThatThrownBy(()->sessions.verify("Bearer token")).isInstanceOfSatisfying(ApiProblem.class,error->assertThat(error.status()).isEqualTo(503));
        }
    }
    @Test void redirectsNeverReceiveBearerToken() {
        status=302;
        assertThatThrownBy(()->sessions.verify("Bearer token")).isInstanceOfSatisfying(ApiProblem.class,error->assertThat(error.status()).isEqualTo(503));
    }
    @Test void oversizedProfileIsRejected() {
        body="x".repeat(65_537);
        assertThatThrownBy(()->sessions.verify("Bearer token")).isInstanceOfSatisfying(ApiProblem.class,error->assertThat(error.status()).isEqualTo(503));
    }
    @Test void authBaseDoesNotAllowCredentialsOrUnexpectedPaths() {
        for (String invalid:new String[]{"http://user:password@localhost/api/v1/","http://localhost/other/","http://localhost/api/v1/?q=x"})
            assertThatThrownBy(()->new DjangoSessions(invalid,new ObjectMapper())).isInstanceOf(IllegalArgumentException.class);
    }
}

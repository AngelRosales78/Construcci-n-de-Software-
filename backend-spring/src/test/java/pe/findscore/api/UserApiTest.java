package pe.findscore.api;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import pe.findscore.catalog.CatalogController;
import pe.findscore.catalog.CatalogRepository;
import pe.findscore.favorites.FavoritesController;
import pe.findscore.favorites.FavoritesService;
import pe.findscore.security.Account;
import pe.findscore.security.DjangoSessions;
import pe.findscore.security.SecurityConfig;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(value={CatalogController.class,FavoritesController.class},properties="findscore.allowed-origins=http://127.0.0.1:55193",
    excludeAutoConfiguration=org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration.class)
@Import(SecurityConfig.class)
class UserApiTest {
    @Autowired MockMvc mvc;
    @MockitoBean DjangoSessions sessions;
    @MockitoBean CatalogRepository catalog;
    @MockitoBean FavoritesService favorites;
    @BeforeEach void auth() { when(sessions.verify(anyString())).thenReturn(new Account(7,"diego")); }
    @Test void anonymousRequestsCannotReadCatalogOrFavorites() throws Exception {
        mvc.perform(get("/api/v1/companies/search/")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/favorites/")).andExpect(status().isUnauthorized());
        verifyNoInteractions(catalog,favorites,sessions);
    }
    @Test void malformedBearerIsRejectedWithoutCallingDjango() throws Exception {
        mvc.perform(get("/api/v1/favorites/").header("Authorization","Bearer not a token")).andExpect(status().isUnauthorized());
        verifyNoInteractions(sessions,favorites);
    }
    @Test void authOutageDoesNotExposeData() throws Exception {
        when(sessions.verify(anyString())).thenThrow(new ApiProblem(503,"No se pudo verificar la sesión."));
        mvc.perform(get("/api/v1/favorites/").header("Authorization","Bearer token")).andExpect(status().isServiceUnavailable());
        verifyNoInteractions(favorites);
    }
    @Test void revokedSessionKeepsClientSignal() throws Exception {
        when(sessions.verify(anyString())).thenThrow(new ApiProblem(401,Map.of("code","token_blacklisted")));
        mvc.perform(get("/api/v1/favorites/").header("Authorization","Bearer token"))
            .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("token_blacklisted"));
    }
    @Test void administrationIsNotServedHere() throws Exception {
        mvc.perform(get("/api/v1/admin/users/").header("Authorization","Bearer token")).andExpect(status().isForbidden());
    }
    @Test void favoriteOwnerComesFromSessionNotSubmittedJson() throws Exception {
        when(favorites.add(7,"AAPL")).thenReturn(new FavoritesService.Mutation(true,Map.of("id",9,"ticker","AAPL","name","Apple")));
        mvc.perform(post("/api/v1/favorites/").header("Authorization","Bearer token").contentType("application/json")
            .content("{\"ticker\":\"AAPL\",\"user_id\":999}"))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.owner_id").value("7"));
        verify(favorites).add(7,"AAPL");
    }
    @Test void deleteIsAlwaysScopedToAuthenticatedOwner() throws Exception {
        mvc.perform(delete("/api/v1/favorites/9/").header("Authorization","Bearer token")).andExpect(status().isNoContent());
        verify(favorites).delete(7,9);
    }
    @Test void foreignAndMissingFavoritesHaveSame404() throws Exception {
        doThrow(new ApiProblem(404,"No encontrado.")).when(favorites).delete(7,9);
        mvc.perform(delete("/api/v1/favorites/9/").header("Authorization","Bearer token"))
            .andExpect(status().isNotFound()).andExpect(jsonPath("$.detail").value("No encontrado."));
    }
    @Test void listHasPrivateNoStorePolicy() throws Exception {
        when(favorites.list(7)).thenReturn(Map.of("owner_id","7","results",List.of()));
        mvc.perform(get("/api/v1/favorites/").header("Authorization","Bearer token"))
            .andExpect(status().isOk()).andExpect(header().string("Cache-Control",org.hamcrest.Matchers.containsString("no-store")));
    }
    @Test void browserPreflightIsAllowedOnlyForConfiguredOrigin() throws Exception {
        mvc.perform(options("/api/v1/favorites/").header("Origin","http://127.0.0.1:55193")
            .header("Access-Control-Request-Method","POST").header("Access-Control-Request-Headers","authorization,content-type"))
            .andExpect(status().isOk()).andExpect(header().string("Access-Control-Allow-Origin","http://127.0.0.1:55193"));
        mvc.perform(options("/api/v1/favorites/").header("Origin","https://unknown.example")
            .header("Access-Control-Request-Method","POST")).andExpect(status().isForbidden());
    }
}

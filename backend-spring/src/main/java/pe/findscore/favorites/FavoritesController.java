package pe.findscore.favorites;

import java.util.Map;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import pe.findscore.security.Account;

@RestController
public class FavoritesController {
    private final FavoritesService favorites;
    public FavoritesController(FavoritesService favorites) { this.favorites=favorites; }
    @GetMapping("/api/v1/favorites/") ResponseEntity<?> list(@AuthenticationPrincipal Account account) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore().cachePrivate()).body(favorites.list(account.id()));
    }
    @PostMapping("/api/v1/favorites/") ResponseEntity<?> add(@AuthenticationPrincipal Account account,@RequestBody Map<String,Object> body) {
        var result=favorites.add(account.id(),body.get("ticker"));
        return ResponseEntity.status(result.created()?201:200).cacheControl(CacheControl.noStore().cachePrivate()).body(
            Map.of("schema_version","favorites-v1","owner_id",Long.toString(account.id()),"favorite",result.favorite()));
    }
    @DeleteMapping("/api/v1/favorites/{id}/") ResponseEntity<?> delete(@AuthenticationPrincipal Account account,@PathVariable long id) {
        favorites.delete(account.id(),id); return ResponseEntity.noContent().build();
    }
}

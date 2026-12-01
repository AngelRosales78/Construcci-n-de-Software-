package pe.findscore.favorites;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.findscore.api.ApiProblem;

@Service
public class FavoritesService {
    private final JdbcTemplate db;
    private final ObjectMapper json;
    public FavoritesService(JdbcTemplate db,ObjectMapper json) { this.db=db; this.json=json; }
    public record Mutation(boolean created,Map<String,Object> favorite) {}
    private List<Map<String,Object>> rows(long owner) {
        return db.query("SELECT f.id,c.ticker,c.name FROM api_favorite f JOIN companies c ON c.id=f.company_id WHERE f.user_id=? ORDER BY f.id DESC",
            (rs,n)->Map.<String,Object>of("id",rs.getLong("id"),"ticker",rs.getString("ticker"),"name",rs.getString("name")),owner);
    }
    public Map<String,Object> list(long owner) {
        var rows=rows(owner); String version;
        try { version=HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(json.writeValueAsBytes(rows))); }
        catch (JsonProcessingException|NoSuchAlgorithmException error) { throw new IllegalStateException("Unable to version favorites",error); }
        var result=new LinkedHashMap<String,Object>(); result.put("schema_version","favorites-v1"); result.put("owner_id",Long.toString(owner));
        result.put("version",version); result.put("fetched_at",Instant.now().toString()); result.put("results",rows); return result;
    }
    private void lockOwner(long owner) {
        // Same lock order as Django: user first, then personal state. Both servers serialize writes.
        var ids=db.queryForList("SELECT id FROM auth_user WHERE id=? AND is_active=true FOR UPDATE",Long.class,owner);
        if (ids.isEmpty()) throw new ApiProblem(401,"La sesión no es válida.");
        db.update("INSERT INTO api_personalstate(user_id,version) VALUES (?,0) ON CONFLICT(user_id) DO NOTHING",owner);
    }
    private void bump(long owner) { db.update("UPDATE api_personalstate SET version=version+1 WHERE user_id=?",owner); }
    @Transactional public Mutation add(long owner,Object value) {
        if (!(value instanceof String ticker)||!ticker.strip().matches("[A-Za-z0-9.\\-]{1,10}"))
            throw new ApiProblem(400,Map.of("ticker",List.of("Indique un símbolo válido del catálogo.")));
        ticker=ticker.strip().toUpperCase(java.util.Locale.ROOT); lockOwner(owner);
        var companies=db.queryForList("SELECT id FROM companies WHERE ticker=?",Long.class,ticker);
        if (companies.isEmpty()) throw new ApiProblem(404,"No encontrado.");
        int inserted=db.update("INSERT INTO api_favorite(user_id,company_id,created_at) VALUES (?,?,CURRENT_TIMESTAMP) ON CONFLICT(user_id,company_id) DO NOTHING",owner,companies.get(0));
        if (inserted>0) bump(owner);
        final String requested=ticker;
        return new Mutation(inserted>0,rows(owner).stream().filter(row->requested.equals(row.get("ticker"))).findFirst().orElseThrow());
    }
    @Transactional public void delete(long owner,long id) {
        lockOwner(owner);
        var owned=db.queryForList("SELECT id FROM api_favorite WHERE id=? AND user_id=?",Long.class,id,owner);
        if (owned.isEmpty()) throw new ApiProblem(404,"No encontrado.");
        // Django collects this M2M relation itself; JDBC must remove only the owned favorite's assignments.
        db.update("DELETE FROM api_favoritetag_favorites WHERE favorite_id=?",id);
        db.update("DELETE FROM api_favorite WHERE id=? AND user_id=?",id,owner); bump(owner);
    }
}

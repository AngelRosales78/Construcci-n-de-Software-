package pe.findscore.catalog;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import pe.findscore.api.ApiProblem;

@Repository
public class CatalogRepository {
    public static final Map<String,String> SECTORS=new LinkedHashMap<>();
    static {
        SECTORS.put("technology","Technology"); SECTORS.put("healthcare","Healthcare");
        SECTORS.put("financials","Financials"); SECTORS.put("consumer_discretionary","Consumer Discretionary");
        SECTORS.put("consumer_staples","Consumer Staples"); SECTORS.put("industrials","Industrials");
        SECTORS.put("energy","Energy"); SECTORS.put("materials","Materials"); SECTORS.put("utilities","Utilities");
        SECTORS.put("real_estate","Real Estate"); SECTORS.put("communication_services","Communication Services");
    }
    private static final String ANNUAL="EXISTS(SELECT 1 FROM annual_financial_statements a WHERE a.company_id=c.id)";
    private final JdbcTemplate db;
    public CatalogRepository(JdbcTemplate db) { this.db=db; }

    public record Search(String query, String sector, String ordering, boolean withData) {}
    public Search validate(String q, String sector, String ordering, String withData) {
        q=q.strip(); sector=sector.strip().toLowerCase(java.util.Locale.ROOT); ordering=ordering.strip();
        if (q.length()>200) throw new ApiProblem(400,Map.of("q",List.of("La búsqueda admite hasta 200 caracteres.")));
        for (var entry:SECTORS.entrySet()) if (entry.getValue().equalsIgnoreCase(sector)) sector=entry.getKey();
        if (!sector.isEmpty()&&!SECTORS.containsKey(sector)) throw new ApiProblem(400,Map.of("sector",List.of("El sector no es válido.")));
        if (ordering.isEmpty()) ordering="name";
        if (!List.of("name","-name","market_cap","-market_cap").contains(ordering)) throw new ApiProblem(400,Map.of("ordering",List.of("El orden no es válido.")));
        if (!List.of("","true","false").contains(withData.strip())) throw new ApiProblem(400,Map.of("with_data",List.of("Use true o false.")));
        return new Search(q,sector,ordering,"true".equals(withData.strip()));
    }

    private String where(Search search,List<Object> args) {
        String where=" WHERE c.is_active=true";
        if (!search.query().isEmpty()) {
            where+=" AND (c.ticker=? OR (setweight(to_tsvector('simple',c.name),'A') || setweight(to_tsvector('simple',c.ticker),'B')) @@ plainto_tsquery('simple',?))";
            args.add(search.query().toUpperCase(java.util.Locale.ROOT)); args.add(search.query());
        }
        if (!search.sector().isEmpty()) { where+=" AND c.sector=?"; args.add(search.sector()); }
        if (search.withData()) where+=" AND (c.market_cap IS NOT NULL OR c.per IS NOT NULL OR c.roe IS NOT NULL OR "+ANNUAL+")";
        return where;
    }
    public long count(Search search) {
        var args=new ArrayList<Object>();
        return db.queryForObject("SELECT count(*) FROM companies c"+where(search,args),Long.class,args.toArray());
    }
    public List<Map<String,Object>> search(Search search,int page) {
        var args=new ArrayList<Object>(); String where=where(search,args);
        String ordering=switch(search.ordering()) {
            case "-name" -> "lower(c.name) DESC,c.ticker";
            case "market_cap" -> "c.market_cap ASC NULLS LAST,c.ticker";
            case "-market_cap" -> "c.market_cap DESC NULLS LAST,c.ticker";
            default -> "lower(c.name),c.ticker";
        };
        args.add(20); args.add(((long)page-1)*20);
        return db.query("SELECT c.id,c.ticker,c.name,c.sector,c.logo_url,c.is_index_member,c.market_cap,c.per,c.roe,"
            +ANNUAL+" AS has_annual_data,EXISTS(SELECT 1 FROM price_history p WHERE p.company_id=c.id) AS has_price_data,"
            +"COALESCE(NULLIF(c.catalog_details->>'industry_label',''),c.catalog_details->>'industry','') AS industry FROM companies c"
            +where+" ORDER BY "+ordering+" LIMIT ? OFFSET ?",(rs,n)->company(rs),args.toArray());
    }
    private Map<String,Object> company(ResultSet rs) throws SQLException {
        var row=new LinkedHashMap<String,Object>();
        for (String field:List.of("id","ticker","name","sector","logo_url","is_index_member","has_annual_data","has_price_data","industry")) row.put(field,rs.getObject(field));
        row.put("sector_display",SECTORS.getOrDefault(rs.getString("sector"),rs.getString("sector")));
        for (String field:List.of("market_cap","per","roe")) {
            var value=rs.getBigDecimal(field); row.put(field,value==null?null:value.toPlainString());
        }
        return row;
    }
    public List<Map<String,Object>> autocomplete(String query) {
        if (query.strip().length()>200) throw new ApiProblem(400,Map.of("q",List.of("La búsqueda admite hasta 200 caracteres.")));
        if (query.isBlank()) return List.of();
        // Prefix matching without SQL wildcard interpretation; the catalog is read directly.
        String prefix=query.strip().toLowerCase(java.util.Locale.ROOT);
        return db.query("SELECT ticker,name FROM companies WHERE is_active=true AND (starts_with(lower(ticker),?) OR starts_with(lower(name),?)) ORDER BY lower(name),lower(ticker) LIMIT 10",
            (rs,n)->Map.<String,Object>of("ticker",rs.getString("ticker"),"name",rs.getString("name")),prefix,prefix);
    }
}

package pe.findscore.catalog;

import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import pe.findscore.api.ApiProblem;

@RestController
public class CatalogController {
    private final CatalogRepository catalog;
    public CatalogController(CatalogRepository catalog) { this.catalog=catalog; }
    @GetMapping("/api/v1/companies/search/")
    Map<String,Object> search(@RequestParam(defaultValue="") String q,@RequestParam(defaultValue="") String sector,
        @RequestParam(defaultValue="name") String ordering,@RequestParam(name="with_data",defaultValue="") String withData,
        @RequestParam(defaultValue="1") String page) {
        var search=catalog.validate(q,sector,ordering,withData); long count=catalog.count(search);
        long pages=Math.max(1,(count+19)/20); int number;
        try { number="last".equals(page)?Math.toIntExact(pages):Integer.parseInt(page); }
        catch (ArithmeticException|NumberFormatException error) { throw new ApiProblem(404,"Página no válida."); }
        if (number<1||number>pages) throw new ApiProblem(404,"Página no válida.");
        var result=new LinkedHashMap<String,Object>(); result.put("count",count);
        result.put("next",number<pages?link(number+1):null); result.put("previous",number>1?link(number-1):null);
        result.put("results",catalog.search(search,number)); return result;
    }
    private String link(int page) {
        return ServletUriComponentsBuilder.fromCurrentRequest().replaceQueryParam("page",page).build().toUriString();
    }
    @GetMapping("/api/v1/companies/sectors/") Map<String,Object> sectors() {
        return Map.of("sectors",CatalogRepository.SECTORS.entrySet().stream()
            .map(e->Map.of("value",e.getKey(),"label",e.getValue())).toList());
    }
    @GetMapping("/api/v1/companies/autocomplete/") Map<String,Object> autocomplete(@RequestParam(defaultValue="") String q) {
        return Map.of("suggestions",catalog.autocomplete(q));
    }
}

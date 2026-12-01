package pe.findscore.api;

import java.util.Map;

public class ApiProblem extends RuntimeException {
    private final int status;
    private final Map<String, ?> body;
    public ApiProblem(int status, String detail) { this(status, Map.of("detail", detail)); }
    public ApiProblem(int status, Map<String, ?> body) { super("API request rejected: " + status); this.status=status; this.body=body; }
    public int status() { return status; }
    public Map<String, ?> body() { return body; }
}

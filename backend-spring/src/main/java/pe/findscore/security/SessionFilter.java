package pe.findscore.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;
import pe.findscore.api.ApiProblem;

public class SessionFilter extends OncePerRequestFilter {
    private final DjangoSessions sessions;
    private final ObjectMapper json;
    public SessionFilter(DjangoSessions sessions, ObjectMapper json) { this.sessions=sessions; this.json=json; }
    @Override protected boolean shouldNotFilter(HttpServletRequest request) {
        return "/health".equals(request.getRequestURI()) || "OPTIONS".equals(request.getMethod());
    }
    @Override protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
        throws ServletException, IOException {
        String bearer=request.getHeader("Authorization");
        if (bearer!=null) {
            if (!bearer.matches("Bearer [A-Za-z0-9_.-]{1,8192}")) {
                reject(response, new ApiProblem(401, "El encabezado de sesión no es válido.")); return;
            }
            try {
                Account account=sessions.verify(bearer);
                SecurityContextHolder.getContext().setAuthentication(
                    UsernamePasswordAuthenticationToken.authenticated(account, null, List.of()));
            } catch (ApiProblem error) { reject(response, error); return; }
        }
        chain.doFilter(request, response);
    }
    private void reject(HttpServletResponse response, ApiProblem error) throws IOException {
        response.setStatus(error.status()); response.setContentType("application/json;charset=UTF-8");
        response.setHeader("Cache-Control", "no-store");
        if (error.status()==401) response.setHeader("WWW-Authenticate", "Bearer");
        json.writeValue(response.getOutputStream(), error.body());
    }
}

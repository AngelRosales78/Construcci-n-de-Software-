package pe.findscore.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
public class SecurityConfig {
    @Bean SecurityFilterChain security(HttpSecurity http, DjangoSessions sessions, ObjectMapper json) throws Exception {
        return http.csrf(csrf->csrf.disable()).cors(cors->{})
            .sessionManagement(session->session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .requestCache(cache->cache.disable()).formLogin(form->form.disable()).httpBasic(basic->basic.disable())
            .logout(logout->logout.disable())
            .authorizeHttpRequests(auth->auth.requestMatchers("/health").permitAll()
                .requestMatchers("/api/v1/admin/**", "/api/v1/auth/admin/**").denyAll().anyRequest().authenticated())
            .exceptionHandling(errors->errors.authenticationEntryPoint((req,res,error)-> {
                res.setStatus(401); res.setContentType("application/json;charset=UTF-8"); res.setHeader("WWW-Authenticate", "Bearer");
                json.writeValue(res.getOutputStream(), Map.of("detail", "Inicia sesión para continuar."));
            }).accessDeniedHandler((req,res,error)-> {
                res.setStatus(403); res.setContentType("application/json;charset=UTF-8");
                json.writeValue(res.getOutputStream(), Map.of("detail", "La administración se realiza desde Django."));
            }))
            .addFilterBefore(new SessionFilter(sessions,json), UsernamePasswordAuthenticationFilter.class).build();
    }

    @Bean CorsConfigurationSource corsConfigurationSource(@Value("${findscore.allowed-origins}") String origins) {
        CorsConfiguration config=new CorsConfiguration();
        config.setAllowedOrigins(Arrays.stream(origins.split(",")).map(String::trim).filter(s->!s.isBlank()).toList());
        config.setAllowedMethods(List.of("GET","POST","DELETE","OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization","Content-Type","Accept"));
        config.setAllowCredentials(false);
        var source=new UrlBasedCorsConfigurationSource(); source.registerCorsConfiguration("/**",config); return source;
    }
}

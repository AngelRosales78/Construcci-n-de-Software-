package pe.findscore.api;

import java.util.Map;
import org.springframework.dao.DataAccessException;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestControllerAdvice
public class ApiErrors {
    @ExceptionHandler(ApiProblem.class)
    ResponseEntity<?> known(ApiProblem error) { return ResponseEntity.status(error.status()).body(error.body()); }
    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class})
    ResponseEntity<?> invalid(Exception error) { return ResponseEntity.badRequest().body(Map.of("detail", "La solicitud no es válida.")); }
    @ExceptionHandler(DataAccessException.class)
    ResponseEntity<?> database(DataAccessException error) { return ResponseEntity.status(503).body(Map.of("detail", "Los datos no están disponibles temporalmente.")); }
}

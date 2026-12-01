# Spring Boot en FINDSCORE: primera etapa funcional

Estado: 01/12/2026. Es una migración en curso. La existencia de este servidor no
significa que todas las funciones de usuario ya se hayan trasladado desde Django.

## Qué funciona ahora

La web puede enviar la búsqueda de empresas y los favoritos a Spring Boot. Spring
consulta y escribe directamente en la misma PostgreSQL que Django. Conserva los
identificadores, las cuentas y los favoritos existentes. Administración sigue en
Django. Android todavía conserva su configuración anterior: no se modificó Kotlin.

| Operación | Implementación en esta etapa |
|---|---|
| `GET /api/v1/companies/search/` | Spring + PostgreSQL: búsqueda de texto completo, sector, orden y paginación de 20 resultados |
| `GET /api/v1/companies/autocomplete/` | Spring + PostgreSQL: prefijo, diez sugerencias, empresas activas |
| `GET /api/v1/companies/sectors/` | Spring: catálogo de sectores compatible con los clientes |
| `GET/POST /api/v1/favorites/` | Spring + PostgreSQL: lista privada y alta idempotente |
| `DELETE /api/v1/favorites/{id}/` | Spring + PostgreSQL: propietario verificado, elimina asignaciones de etiquetas y actualiza versión compartida |
| `GET /health` | Spring: disponibilidad de PostgreSQL, sin datos privados |
| Acceso, registro, renovación de sesión y perfil | Django; autoridad de identidad compartida durante la transición |
| Cálculos financieros, comparaciones, IA, planes, pagos, reportes, avisos y demás operaciones | Django; pendientes de migración |

Los endpoints pendientes no tienen un reenvío genérico en Spring. Los clientes
continúan enviándolos a Django. No presenten esta etapa como una migración total
ni como cumplimiento completo del diagrama del profesor.

## Dónde está el código

- `backend-spring/pom.xml`: Java 17, Spring Boot 3.5.16, Web, Security, JDBC,
  PostgreSQL y pruebas.
- `backend-spring/src/main/java/pe/findscore/security/`: verificación de sesión,
  permisos, errores 401/403/503 y acceso desde el navegador.
- `backend-spring/src/main/java/pe/findscore/catalog/`: consultas y validación del
  catálogo, con parámetros SQL y una lista permitida de ordenamientos.
- `backend-spring/src/main/java/pe/findscore/favorites/`: transacciones y controles
  de propietario para favoritos.
- `frontend/src/services/userDataRouting.js`: selección explícita de los endpoints
  migrados; administración y las demás funciones conservan su servidor actual.
- `tools/Start-SpringUserApi.ps1`: arranque local opcional y conexión de la web.
- `tools/verify_spring_backend.py`: verificación conjunta con dos servidores reales
  y una base PostgreSQL temporal exclusiva.

Se eligió Spring JDBC para mapear expresamente las tablas que ya administra Django.
Spring no crea ni altera el esquema. Las migraciones continúan siendo responsabilidad
de Django; agregar un segundo administrador del esquema podría generar divergencias.

## Cómo se conserva la seguridad

Spring recibe el mismo Bearer que usa la web. Para cada solicitud protegida, consulta
el endpoint fijo de perfil de Django. Django verifica firma, caducidad, contraseña,
usuario activo, versión de sesión y revocación. No se extrae un usuario de un token
sin verificar, no se copian contraseñas ni claves de firma y no se cachean permisos.

La comunicación de verificación tiene tiempos máximos y rechaza redirecciones,
perfiles malformados y respuestas demasiado grandes. Si Django no puede verificar
la sesión, Spring responde 503 y no entrega datos. Una sesión rechazada produce
401; una sesión revocada conserva el código que interpretan los clientes cuando
Django lo devuelve. Este diseño implica que Django sigue siendo una dependencia
de autenticación: Spring aún no es un servidor de identidad independiente.

En favoritos, el propietario procede de la sesión, no del JSON enviado por el cliente.
Ambos servidores bloquean primero la fila del usuario para coordinar escrituras.
Se conservan la restricción única de favorito, las etiquetas y la versión de datos
personales. Las rutas administrativas se rechazan en Spring, incluso con una sesión.

## Arranque en la laptop de Diego

Requiere la plataforma local ya iniciada, Java 17 y Maven. Primero, desde
`backend-spring`, ejecutar:

```powershell
mvn package
```

Después, desde la raíz del repositorio:

```powershell
.\tools\Start-SpringUserApi.ps1 -ConnectWeb
```

El script inicia Spring en `127.0.0.1:58030`, conectado a la base local existente
del puerto 55432 y a la autenticación Django del 58020. Reinicia solo la web local
identificada en el registro del proyecto, con ambas direcciones configuradas.
Conserva cuentas y datos. No ejecuta importaciones ni cambia el esquema.

Para otro equipo, configurar las variables de `backend-spring/.env.example` como
variables del proceso. Spring no lee automáticamente ese archivo. Si la base exige
contraseña, exportar `SPRING_DATABASE_PASSWORD`; no pasarla por parámetros ni Git.
La dirección de PostgreSQL y la autoridad Django deben corresponder al mismo entorno.

Sin `-ConnectWeb`, el script inicia únicamente Spring. Para otra instalación de la
web, antes de lanzar Vite:

```powershell
$env:VITE_API_URL='http://127.0.0.1:58020/api/v1'
$env:VITE_USER_DATA_API_URL='http://127.0.0.1:58030/api/v1'
npm run dev
```

Si no se configura `VITE_USER_DATA_API_URL`, todo continúa usando Django. Si se
configura y Spring cae, se muestra el error: no hay un cambio silencioso de servidor.
Tras volver a iniciar la plataforma con el arranque anterior, repetir el arranque
de Spring con `-ConnectWeb` para activar este recorrido.

## Verificación realizada

- Spring: 18 pruebas aprobadas, sin omitidas, y JAR ejecutable generado.
- Integración real: 19 comprobaciones aprobadas con Spring, Django y PostgreSQL.
  Comprueba datos compartidos en ambos sentidos, contrato del catálogo,
  paginación, null frente a cero, propietario, idempotencia, etiquetas, revocación,
  desactivación de cuenta y caída del servicio de autenticación.
- Web: 211 pruebas aprobadas y compilación de producción correcta. La configuración
  de Vitest incluye ahora archivos `.test.js` además de `.test.jsx`, que antes
  estaban excluidos. Nueve casos nuevos comprueban la selección de servidor.
- Entorno local existente: se verificaron sin modificar favoritos la igualdad del
  catálogo de Tecnología (75 empresas) y los favoritos devueltos por ambos servidores,
  la activación de la dirección Spring en la web y el permiso CORS del navegador.
- No se realizaron cobros, envíos reales de correo ni consultas a la IA.
- No se instaló un APK ni se comprobó todavía el recorrido móvil con Spring.

Para repetir la prueba conjunta desde la raíz con el Python del proyecto:

```powershell
..\validation_env\Scripts\python.exe -B tools/verify_spring_backend.py
```

La herramienta crea una base aleatoria `test_findscore_spring_*`, aplica allí las
migraciones, usa cuentas ficticias sin correo y la elimina al finalizar. No acepta
la base de presentación como destino. Los resultados quedan en el directorio
ignorado `backend-spring/target/cross-backend-verification/`.

## Siguientes etapas

1. Trasladar la ficha financiera, cálculos y comparaciones con pruebas que contrasten
   cifras, precisión decimal, fechas y permisos con Django.
2. Trasladar planes, límites de IA, pagos y reportes conservando idempotencia,
   comprobantes, colas y verificación de propietario. No duplicar estas operaciones
   entre servidores sin definir primero cuál es responsable de cada escritura.
3. Completar las demás funciones de usuario, definir el destino final de la identidad
   compartida y probar el recorrido completo de la web con Spring.
4. Con el contrato completo comprobado, enviar a Angel el prompt de conexión de Kotlin.

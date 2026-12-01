# Defensa técnica de FINDSCORE

Esta guía se basa en el código revisado en la rama `magallanes-sprint4`, a partir de `e71c840`. Diego Magallanes explica la web; Angel Rosales explica Android. Las razones de elección que siguen son justificaciones técnicas que pueden defender con este código. No prueban que hubieran comparado formalmente todas las alternativas al comenzar el proyecto.

## Primero: qué arquitectura sí pueden afirmar

«FINDSCORE utiliza una arquitectura cliente-servidor con API REST. En la web organizamos React con MVVM: los componentes muestran, los ViewModels mantienen estado y acciones y los repositorios acceden a la API. Django concentra las reglas de negocio y utiliza su ORM para persistir en PostgreSQL. Los reportes se procesan en una cola persistente propia».

El backend es un monolito organizado por módulos. Separar archivos de autenticación, pagos o IA no convierte por sí solo el sistema en microservicios. No hay evidencia suficiente para presentarlo como Clean Architecture o arquitectura hexagonal.

**Actualización del 01/12/2026 frente a la diapositiva del profesor:** se incorporó `backend-spring`, con catálogo y favoritos nativos en PostgreSQL y autenticación verificada por Django. La web puede usar estos endpoints mediante una configuración explícita. El resto de las funciones de usuario y la conexión móvil siguen pendientes de migración. Los recorridos Django de esta guía siguen siendo válidos para las funciones no migradas; para el nuevo recorrido consulte [Migración Spring Boot](MIGRACION_SPRING_BOOT.md). No afirmen que esta primera etapa ya reproduce por completo la separación del profesor. Fuente: [presentación del profesor, diapositiva 4](https://docs.google.com/presentation/d/1S8VRr9wRNqx1zs06N6DPfVIqCPsBaghj/edit).

**Tema que mejor encaja:** Educación, específicamente educación financiera asistida por IA. Esa categoría aparece en la diapositiva 2. Es una clasificación propuesta por el contenido real del proyecto, no una confirmación del profesor. Se puede titular: «FINDSCORE: plataforma de educación financiera para comprender empresas mediante indicadores e inteligencia artificial».

## 1. Arquitectura: un recorrido que puedes demostrar

Ejemplo: abrir Microsoft desde el buscador.

| Paso | Qué ocurre | Archivo para mostrar |
| --- | --- | --- |
| Vista | La pantalla obtiene `company`, `loading` y `error` y representa cada estado | [frontend/src/components/company/CompanyDashboard.jsx:33](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/components/company/CompanyDashboard.jsx:33) |
| ViewModel | Lee el ticker de la URL, solicita la ficha y guarda la respuesta en estado | [frontend/src/viewmodels/useCompanyDashboardViewModel.js:28](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/viewmodels/useCompanyDashboardViewModel.js:28) |
| Repositorio | `summary(ticker)` construye el recurso `/companies/{ticker}/summary/` | [frontend/src/models/companyRepository.js:8](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/models/companyRepository.js:8) |
| Cliente HTTP | Axios agrega la URL base y el token Bearer | [frontend/src/services/api.js:4](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/services/api.js:4) |
| Enrutador del servidor | `/api/v1/` incorpora las rutas del módulo API | [backend/config/urls.py:8](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/config/urls.py:8) y [backend/api/urls.py:40](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/urls.py:40) |
| Vista de API | Django comprueba autenticación y busca la empresa con sus relaciones | [backend/api/views.py:719](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/views.py:719) |
| Negocio y respuesta | Se preparan indicadores, disponibilidad y cotización, y se devuelve JSON | [backend/api/views.py:686](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/views.py:686) |
| Persistencia | Los modelos definen relaciones y restricciones en la base | [backend/api/models.py:391](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/models.py:391) y [backend/api/models.py:448](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/models.py:448) |

La respuesta recorre las mismas piezas de vuelta. `setCompany` actualiza estado y React vuelve a representar el componente.

```text
28:   useEffect(() => {
29:     let active = true
30:     const fetchCompany = async () => {
31:       setLoading(true)
32:       setError(null)
33:       setVisitError('')
34:       setCompany(null)
35:       try {
36:         const response = await companyRepository.summary(ticker)
37:         if (active) {
38:           setCompany(response)
```

**Qué significa `active`:** impide que una respuesta tardía actualice la pantalla después de cambiar de empresa o desmontar el componente. No cancela la petición HTTP; descarta su resultado en ese estado de la vista. La limpieza se ve en la línea 50 del mismo archivo.

**Por qué `select_related`:** obtiene relaciones de una sola empresa mediante JOIN en lugar de consultarlas por separado. Es una optimización concreta de este recurso, no una afirmación de que toda la aplicación haga una única consulta. [backend/api/views.py:723](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/views.py:723)

**Model no significa lo mismo en ambos lados:** `frontend/src/models` contiene repositorios del cliente. `backend/api/models.py` contiene modelos de Django que representan datos persistentes.

## 2. Tecnologías y por qué tienen sentido aquí

| Herramienta | Uso real y justificación defendible | Qué mostrar |
| --- | --- | --- |
| React | Componentes reutilizables y actualización de la vista con estado. Este proyecto ya organiza estado con hooks; cambiar a Angular exigiría otra estructura sin resolver una necesidad demostrada | [frontend/package.json:14](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/package.json:14) y [frontend/src/components/company/CompanyDashboard.jsx:33](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/components/company/CompanyDashboard.jsx:33) |
| Vite | Servidor de desarrollo y compilación del cliente. `build` genera archivos estáticos; no transforma Django en un servidor web de producción | [frontend/package.json:6](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/package.json:6) y [frontend/vite.config.js:4](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/vite.config.js:4) |
| React Router | Rutas públicas y privadas, parámetros de ticker y consulta para conservar selecciones | [frontend/src/App.jsx:24](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/App.jsx:24) |
| Axios | Cliente HTTP compartido con interceptores de autenticación, renovación y errores. `fetch` también serviría, pero aquí esas reglas ya están centralizadas | [frontend/src/services/api.js:6](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/services/api.js:6) y [frontend/src/services/api.js:41](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/services/api.js:41) |
| React Hook Form y Yup | Capturan y validan formularios sin repetir reglas en cada input. La validación del navegador orienta al usuario; Django vuelve a validar por seguridad | [frontend/src/viewmodels/useRegisterViewModel.js:13](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/viewmodels/useRegisterViewModel.js:13), [frontend/src/utils/validationSchemas.js:8](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/utils/validationSchemas.js:8) y [backend/api/serializers.py:14](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/serializers.py:14) |
| Django y DRF | ORM, autenticación, serialización y permisos sobre una API JSON. Reducen el trabajo manual de un servidor HTTP construido desde cero | [backend/requirements.txt:1](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/requirements.txt:1), [backend/api/serializers.py:14](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/serializers.py:14) y [backend/api/views.py:719](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/views.py:719) |
| PostgreSQL | Relaciones usuario-empresa, unicidad y transacciones. Los bloqueos de filas ayudan a evitar pagos o consumos duplicados. Ese diseño relacional está explícito en modelos y servicios | [backend/config/settings.py:47](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/config/settings.py:47), [backend/api/models.py:293](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/models.py:293) y [backend/api/ai_allowance.py:54](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/ai_allowance.py:54) |
| SimpleJWT | Tokens de acceso y renovación, rotación y blacklist. Evita diseñar un formato de token propio | [backend/config/settings.py:97](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/config/settings.py:97) y [backend/api/authentication.py:5](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/authentication.py:5) |
| Redis | Índice de sugerencias y espejo del historial; también hay utilidades de blacklist. PostgreSQL sigue siendo la fuente del historial | [backend/api/search_cache.py:28](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/search_cache.py:28) y [backend/api/search_cache.py:47](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/search_cache.py:47) |
| Highcharts y Recharts | Highcharts representa series de precios y su navegación; Recharts construye el radar. Representan datos ya calculados, no consultan estados financieros por sí solos | [frontend/src/components/company/PriceChart.jsx:1](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/components/company/PriceChart.jsx:1) y [frontend/src/components/company/PillarRadar.jsx:1](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/components/company/PillarRadar.jsx:1) |
| ReportLab y pypdf | Generación vectorial del PDF y lectura de sus páginas. El informe se dibuja desde una copia de los datos, sin preguntar al modelo mientras se renderiza | [backend/api/reporting.py:123](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/reporting.py:123) |
| Waitress | Servidor WSGI usado por el iniciador local en Windows. Gunicorn está declarado para otro entorno, pero no es el proceso que inicia esta presentación | [tools/Resume-Platform.ps1:28](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/tools/Resume-Platform.ps1:28) |
| Vitest y Testing Library | Verifican estados e interacción de los componentes. Las pruebas de arquitectura también revisan que vistas y repositorios no se mezclen | [frontend/src/viewmodels/Architecture.test.jsx:6](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/viewmodels/Architecture.test.jsx:6) |
| pytest y pytest-django | Verifican permisos, cálculos, idempotencia y contratos con una base de pruebas | [backend/api/test_ai_allowance.py:1](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/test_ai_allowance.py:1) y [backend/api/test_sprint3_completion.py:96](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/test_sprint3_completion.py:96) |

**No confundas dependencia declarada con función activa:** Celery y Zustand aparecen en los manifiestos. La cola actual del PDF es `report_worker`, con trabajos en PostgreSQL; no se debe atribuir a Celery. Tampoco hay que afirmar que todo el estado React utiliza Zustand. `package-lock.json` fija la resolución npm, mientras `requirements.txt` declara versiones Python con `==`. [frontend/package.json:14](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/package.json:14), [backend/config/settings.py:159](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/config/settings.py:159), [backend/api/report_views.py:186](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/report_views.py:186)

## 3. APIs, credenciales, sesión y errores

### Autenticación de extremo a extremo

1. El login envía usuario y contraseña a `/auth/token/`. [frontend/src/services/authService.js:19](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/services/authService.js:19)
2. La API devuelve `access`, `refresh` y datos del usuario. La contraseña no se devuelve: su campo es `write_only` y `create_user` aplica el hasher configurado. [backend/api/serializers.py:23](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/serializers.py:23), [backend/api/serializers.py:61](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/serializers.py:61), [backend/config/settings.py:89](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/config/settings.py:89)
3. El cliente guarda la sesión y un interceptor añade `Authorization: Bearer ...`. [frontend/src/services/sessionStore.js:5](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/services/sessionStore.js:5), [frontend/src/services/api.js:13](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/services/api.js:13)
4. Ante un 401 renovable, Axios solicita otro acceso y reintenta una vez. `isRefreshing` y `failedQueue` evitan lanzar renovaciones simultáneas por todas las peticiones fallidas. [frontend/src/services/api.js:26](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/services/api.js:26), [frontend/src/services/api.js:52](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/services/api.js:52)
5. El servidor valida el token y la versión de sesión `sv`. Cambiar esa versión permite revocar sesiones aunque el token todavía no haya caducado. [backend/api/authentication.py:5](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/authentication.py:5)

```text
13: api.interceptors.request.use(
14:   (config) => {
15:     const token = localStorage.getItem('access_token');
16:     if (token) {
17:       config.headers.Authorization = `Bearer ${token}`;
18:     }
19:     return config;
```

**JWT no cifra automáticamente el contenido.** Se valida firma y caducidad; no se debe guardar una contraseña dentro del payload. En esta web los tokens están en `localStorage`: un ataque XSS podría leerlos. No presenten ese almacenamiento como infalible. Una evolución de producción podría evaluar cookies HttpOnly, HTTPS y una política CSP, considerando también CSRF y la arquitectura de dominios.

**Ruta privada no equivale a permiso del servidor:** `ProtectedRoute` mejora la navegación. Una petición directa tiene que superar los permisos de DRF. Cambiar `role` en el navegador no convierte al usuario en administrador. En la gestión administrativa se exige usuario activo, `is_staff` e `is_superuser`. [frontend/src/components/auth/ProtectedRoute.jsx:4](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/components/auth/ProtectedRoute.jsx:4), [backend/config/settings.py:66](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/config/settings.py:66), [backend/api/user_management.py:41](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/user_management.py:41)

### Servicios externos

| Servicio | Qué entra y sale | Archivo y límite |
| --- | --- | --- |
| Yahoo Finance | Se descargan precios ajustados y se importan referencias financieras; se conservan fuente y fecha | [backend/api/market_provider.py:33](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/market_provider.py:33), [backend/api/market_provider.py:42](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/market_provider.py:42) y [backend/api/provider_financials.py:45](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/provider_financials.py:45). No representa una cotización en vivo |
| SEC | Se procesan evidencias de reportes para referencias verificables de Altman-Z | [backend/api/sec_altman.py:50](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/sec_altman.py:50) y [backend/api/management/commands/import_altman_references.py:1](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/management/commands/import_altman_references.py:1). La fecha del balance no se reemplaza por la fecha actual |
| Servicio Qwen del instituto | El backend envía mensajes y un esquema JSON a una API compatible con OpenAI. La respuesta vuelve al servidor para validarse | [backend/api/assistant_connection.py:27](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/assistant_connection.py:27). «Compatible» describe el formato de la API, no implica que el modelo lo ejecute OpenAI |
| Mercado Pago | El backend crea y verifica órdenes de prueba. Los datos de tarjeta se introducen en el checkout del proveedor | [backend/api/payments.py:72](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/payments.py:72) y [backend/api/payment_views.py:36](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/payment_views.py:36). No se han habilitado cobros reales |
| SMTP | Recuperación y entregas de correo cuando se configuran servidor, credenciales y destinatarios permitidos | [backend/config/settings.py:131](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/config/settings.py:131), [backend/api/delivery_services.py:13](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/delivery_services.py:13) y [backend/api/delivery_services.py:70](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/delivery_services.py:70). Configurado no significa que todos los mensajes hayan sido entregados |
| Firebase | Existe soporte de push para instalaciones autorizadas; depende del archivo de credenciales y configuración del canal | [backend/api/delivery_services.py:30](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/delivery_services.py:30). No se debe afirmar que está operativo sin comprobarlo con Angel |

**Credenciales:** la configuración del servidor lee variables de entorno con `python-decouple`. Muestra los nombres de variables en el código o en el ejemplo, nunca las claves reales. La configuración local de Qwen se carga desde un archivo privado cifrado mediante PowerShell. El código frontend solo recibe `VITE_API_URL`; una clave puesta en `VITE_*` se incorporaría al cliente y no sería secreta. [backend/config/settings.py:13](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/config/settings.py:13), [backend/config/settings.py:142](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/config/settings.py:142), [tools/Load-Assistant-Provider.ps1:2](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/tools/Load-Assistant-Provider.ps1:2), [frontend/src/services/api.js:4](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/services/api.js:4)

**Errores:** distinguir 401 (sesión), 403 (permiso/plan), 409 (conflicto), 429 (cupo o frecuencia) y 503 (servicio no disponible). Los repositorios traducen errores a mensajes comprensibles y el servidor registra fallos internos. [frontend/src/models/sprint3Repository.js:7](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/models/sprint3Repository.js:7), [backend/api/observability.py:5](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/observability.py:5), [backend/api/assistant_views.py:164](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/assistant_views.py:164)

## 4. Reglas de negocio que debes saber explicar

### Altman-Z

El servidor calcula `1,2·X1 + 1,4·X2 + 3,3·X3 + 0,6·X4 + X5`. Los X son relaciones entre componentes del balance. Utiliza `Decimal`, comprueba valores finitos y divisores positivos y clasifica con el valor previo al redondeo: mayor de 2,99, zona favorable; de 1,81 a 2,99, intermedia; menor de 1,81, de atención. Después redondea el valor presentado. [backend/api/views.py:612](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/views.py:612)

```text
641:         with localcontext() as context:
642:             context.prec = 50
643:             assets = values['total_assets']
644:             ratios = (
645:                 values['working_capital'] / assets,
646:                 values['retained_earnings'] / assets,
647:                 values['ebit'] / assets,
648:                 values['equity_value'] / values['total_liabilities'],
649:                 values['sales'] / assets,
650:             )
651:             weights = tuple(map(Decimal, ('1.2', '1.4', '3.3', '0.6', '1.0')))
652:             score = sum(weight * ratio for weight, ratio in zip(weights, ratios))
653:             if score > Decimal('2.99'):
654:                 zone, risk = 'safe', 'low'
655:             elif score >= Decimal('1.81'):
```

No es una nota sobre diez, un porcentaje de quiebra ni una recomendación de compra. El cálculo admite una referencia validada cuando existe y conserva una vía de componentes heredados; por eso deben mostrar también la procedencia y disponibilidad de la ficha, sin afirmar que todos los datos provienen de la misma fuente verificada. [backend/api/views.py:629](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/views.py:629), [backend/api/views.py:686](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/views.py:686)

### Pilares, ausencia y notas

Los ratios se calculan en `pillars.py`; sus notas sobre cien se definen aparte en `pillar_scoring.py`. Los anclajes son una convención académica versionada del proyecto, no un promedio sectorial validado. Como ejemplo ficticio, si un indicador de liquidez vale exactamente 1,5, la interpolación entre 1→50 y 2→100 le asigna 75 puntos. Esa nota no es Altman-Z. [backend/api/pillars.py:111](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/pillars.py:111), [backend/api/pillar_scoring.py:8](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/pillar_scoring.py:8), [backend/api/pillar_scoring.py:35](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/pillar_scoring.py:35)

Si falta un componente, el indicador no pasa a cero: devuelve un estado de ausencia y un motivo. Un divisor cero tampoco genera un ratio. La nota global exige cinco notas compatibles y no redistribuye el peso de las que faltan. [backend/api/pillars.py:16](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/pillars.py:16), [backend/api/pillars.py:108](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/pillars.py:108), [backend/api/pillar_scoring.py:92](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/pillar_scoring.py:92)

### Comparador

Antes de contrastar notas exige coincidencia de períodos completos, metodologías, versiones y disponibilidad. «Ambas empresas son de 2024» no basta. Esta es la razón concreta del aviso observado en Microsoft y Apple. La API controla también que Pro esté activo; la interfaz no decide el permiso definitivo. [backend/api/comparison_views.py:15](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/comparison_views.py:15), [backend/api/comparison_views.py:59](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/comparison_views.py:59)

### Simulaciones

Monte Carlo sobre precios persistidos, con 2.000 trayectorias, doce meses y una semilla reproducible. Requiere al menos 253 observaciones para calibrar. Los escenarios base, optimista y pesimista se extraen como percentiles; no son respuestas de un LLM ni certezas futuras. [backend/api/simulations.py:10](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/simulations.py:10), [backend/api/simulations.py:36](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/simulations.py:36), [backend/api/simulations.py:56](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/simulations.py:56)

### Planes, concurrencia y pagos

Free y Pro se determinan en el servidor según plan, estado y vencimiento. El cupo diario se cuenta por cuenta y día de Lima. Se reserva antes de la primera llamada al modelo, con `transaction.atomic()` y bloqueo de la fila del usuario. Una reserva completada cuenta una respuesta; si falla se libera. Varias llamadas internas para clasificar, redactar o reparar no equivalen necesariamente a varias respuestas descontadas al usuario. El presupuesto del proveedor sí cuenta llamadas físicas. [backend/api/access_views.py:9](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/access_views.py:9), [backend/api/ai_allowance.py:23](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/ai_allowance.py:23), [backend/api/ai_allowance.py:51](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/ai_allowance.py:51), [backend/api/monitoring_services.py:53](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/monitoring_services.py:53)

```text
54:         with transaction.atomic():
55:             # Serializes all new reservations for this account across server workers.
56:             current = User.objects.select_for_update().get(pk=self.user.pk)
57:             usage = allowance(current)
58:             if not usage['remaining']:
59:                 raise AllowanceExceeded(usage)
60:             now = timezone.now()
61:             self.reservation = AIInteraction.objects.create(user=current,
62:                 date=now.astimezone(ZONE).date(), expires_at=now+timedelta(minutes=10))
```

El precio de Pro se toma de la configuración del servidor, no del importe que envíe un navegador. El pago usa un identificador idempotente para reutilizar intentos. Verifica vendedor, orden, referencia, moneda, importe y acreditación antes de activar Pro. En modo local, el propietario autenticado puede consultar el estado sin un webhook público; se exige igualmente un GET al proveedor. Volver del checkout nunca prueba por sí solo que se pagó. [backend/api/payments.py:132](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/payments.py:132), [backend/api/payments.py:196](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/payments.py:196), [backend/api/payments.py:208](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/payments.py:208), [backend/api/payments.py:237](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/payments.py:237)

### PDF y privacidad

Se crea un `ReportJob` con usuario, solicitud y copia de los datos. La respuesta inicial puede ser 202: trabajo aceptado, todavía no terminado. El worker reclama trabajos con bloqueo y `skip_locked`, genera el PDF y guarda su SHA-256. El navegador comprueba tipo, tamaño, firma del archivo y hash antes de descargar. Un hash permite comprobar integridad; no demuestra que una cifra financiera sea verdadera. [backend/api/models.py:171](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/models.py:171), [backend/api/report_views.py:136](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/report_views.py:136), [backend/api/report_views.py:186](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/report_views.py:186), [frontend/src/models/sprint3Repository.js:23](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/models/sprint3Repository.js:23)

El acceso a un trabajo se filtra por usuario, y para un informe comparativo se revalida Pro. Adivinar el UUID de otra cuenta no autoriza su descarga. [backend/api/report_views.py:154](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/report_views.py:154)

## 5. Preguntas sobre botones y pantallas

| Si el jurado señala… | Respuesta y demostración de código |
| --- | --- |
| «Ver cifras de liquidez» | Cambia la sección y lleva al pilar correspondiente. La tarjeta reutiliza los datos de pilares; no inventa otra clasificación. [frontend/src/components/company/CompanyDashboard.jsx:33](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/components/company/CompanyDashboard.jsx:33) y [frontend/src/components/company/PillarPreview.jsx:7](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/components/company/PillarPreview.jsx:7) |
| El selector de año | Modifica `fiscal_year` en la URL y consulta los pilares de ese ejercicio. El año no fuerza a que Altman-Z o el último precio cambien de fecha. [frontend/src/viewmodels/useCompanyDashboardViewModel.js:57](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/viewmodels/useCompanyDashboardViewModel.js:57) |
| «Preguntar a la IA» | Abre la conversación contextual. La acción de preguntar vive en su ViewModel; la respuesta se representa en el componente. [frontend/src/components/company/FinancialAssistant.jsx:48](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/components/company/FinancialAssistant.jsx:48) y [frontend/src/viewmodels/useFinancialAssistantViewModel.js:1](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/viewmodels/useFinancialAssistantViewModel.js:1) |
| «Generar PDF» | Envía las opciones al ViewModel; no tiene que generar primero una explicación. La explicación opcional exige pulsar su propio botón. [frontend/src/components/reports/ReportPanel.jsx:1](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/components/reports/ReportPanel.jsx:1) y [frontend/src/viewmodels/useReportViewModel.js:1](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/viewmodels/useReportViewModel.js:1) |
| «Descargar PDF» | Descarga el trabajo listo de la selección indicada, verifica los bytes y crea un Blob para el navegador. [frontend/src/models/sprint3Repository.js:23](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/models/sprint3Repository.js:23) |
| Animaciones | La preferencia del usuario y `prefers-reduced-motion` determinan si se mueve. Se observan elementos al entrar en la pantalla y se limpian los observadores al salir. [frontend/src/utils/motionPreference.js:5](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/utils/motionPreference.js:5) y [frontend/src/viewmodels/usePageMotion.js:4](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/viewmodels/usePageMotion.js:4) |

Para enseñar estado, muestra `useState`, la carga, el error y el `finally` del ViewModel de la ficha. Para enseñar rutas, muestra `App.jsx`: acceso y registro públicos, resto dentro de `ProtectedRoute`, ticker como parámetro. Las páginas de administración permanecen sujetas al permiso real del backend. [frontend/src/App.jsx:24](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/App.jsx:24)

## 6. Entorno y ejecución: qué hay que señalar

| Configuración | Valor o función en esta presentación | Archivo |
| --- | --- | --- |
| Web local | Puerto 55193 | [tools/Resume-Platform.ps1:31](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/tools/Resume-Platform.ps1:31) |
| API local | Waitress en 127.0.0.1:58020; prefijo `/api/v1` | [tools/Resume-Platform.ps1:27](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/tools/Resume-Platform.ps1:27), [backend/config/urls.py:8](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/config/urls.py:8) |
| PostgreSQL local | Puerto 55432 y base del entorno de presentación | [tools/Resume-Platform.ps1:13](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/tools/Resume-Platform.ps1:13) y [tools/Resume-Platform.ps1:18](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/tools/Resume-Platform.ps1:18) |
| Redis local | Puerto 56379 | [tools/Resume-Platform.ps1:17](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/tools/Resume-Platform.ps1:17) |
| Valores convencionales | Vite 5173, Django por defecto 8000; el iniciador los sustituye para esta instalación | [frontend/vite.config.js:7](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/vite.config.js:7) y [frontend/src/services/api.js:4](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/services/api.js:4) |
| Docker Compose | Solo define PostgreSQL y Redis, con volúmenes. No describe todo el despliegue web | [docker-compose.yml:3](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/docker-compose.yml:3) |
| Migraciones | Se aplican con `manage.py migrate`; evolucionan el esquema de tablas | [tools/Resume-Platform.ps1:22](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/tools/Resume-Platform.ps1:22) y carpeta `backend/api/migrations/` |
| API publicada | Esquema OpenAPI y Swagger en `/api/schema/` y `/api/docs/` | [backend/config/urls.py:9](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/config/urls.py:9) |
| Procesador PDF | Se inicia o reutiliza un proceso `manage.py report_worker` | [tools/Resume-Platform.ps1:37](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/tools/Resume-Platform.ps1:37) |

No describan el servidor Vite de presentación como despliegue productivo. Un despliegue público requiere configurar HTTPS, secretos estables, hosts y orígenes permitidos, distribución de archivos estáticos, copias de seguridad y operación de los workers. Los valores de ejemplo de base de datos y una `SECRET_KEY` generada por omisión no son una configuración de producción. [backend/config/settings.py:9](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/config/settings.py:9), [backend/config/settings.py:47](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/config/settings.py:47)

`CORS` limita qué páginas pueden hacer ciertas peticiones desde un navegador. No reemplaza JWT ni los permisos y no impide que un cliente HTTP directo intente llamar a la API. [backend/config/settings.py:153](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/config/settings.py:153)

## 7. IA del producto y herramientas que ayudaron al desarrollo

**Modelo configurado para el chat:** `Qwen/Qwen3.6-35B-A3B-FP8`, alojado en el servicio del instituto. Se comprobó el nombre de la configuración privada, sin publicar su clave ni su dirección. OpenCode fue una herramienta usada para conectarse al servicio; la web llama desde Django al endpoint compatible `/chat/completions`. [tools/Load-Assistant-Provider.ps1:2](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/tools/Load-Assistant-Provider.ps1:2), [backend/api/assistant_connection.py:27](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/assistant_connection.py:27)

Flujo del chat: petición autenticada, contexto de la empresa y ejercicio, selección de evidencias, redacción con Qwen, validación del JSON y las referencias y representación del texto. El saludo tiene una respuesta directa sin llamar al modelo. La caché de redacción incorpora cuenta, modelo, contexto, pregunta e historial y dura cinco minutos. [backend/api/assistant_views.py:123](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/assistant_views.py:123), [backend/api/assistant_facts.py:78](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/assistant_facts.py:78), [backend/api/assistant_chat.py:87](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/assistant_chat.py:87)

El prompt versionado exige usar marcadores como `[[current_ratio:value]]` y `[[current_ratio:date]]`. El servidor sustituye esos marcadores por la cifra autorizada. Se revisan identificadores, límites de texto, números y afirmaciones restringidas. Una reparación de contenido es el máximo; si la redacción vuelve a fallar su validación se utiliza evidencia revisada y se identifica como lectura por reglas. Esto reduce errores observados, no garantiza comprensión o corrección semántica universal. [backend/api/assistant_prompts.py:3](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/assistant_prompts.py:3), [backend/api/assistant_prompts.py:19](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/assistant_prompts.py:19), [backend/api/assistant_chat.py:176](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/assistant_chat.py:176), [backend/api/assistant_views.py:149](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/assistant_views.py:149)

**Límite concreto que deben conocer:** el chat configurado usa Qwen del instituto, pero el análisis preparado para exportación conserva un proveedor anterior en `127.0.0.1:58110/completion`; la conclusión comparativa también conserva esa vía. No afirmen que todas las funciones de IA ya utilizan la misma conexión. Sin esos servicios disponibles, la función correspondiente puede fallar o devolver su salida de respaldo, según la ruta. La generación del PDF con cifras funciona sin preparar esos análisis. [backend/api/analysis_provider.py:45](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/analysis_provider.py:45), [backend/api/comparison_services.py:1](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/comparison_services.py:1), [backend/api/analysis_views.py:68](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/analysis_views.py:68)

**Fallos de red:** un fallo de transporte del chat devuelve indisponibilidad; el mensaje indica que se conserva la pregunta para reintentar. No se inventa una respuesta nueva para aparentar conexión. El límite de transporte de Qwen es por llamada, no una garantía de duración total si hubo varias operaciones internas. [backend/api/assistant_connection.py:42](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/assistant_connection.py:42), [backend/api/assistant_views.py:164](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/assistant_views.py:164)

**Cómo explicar el uso de herramientas de apoyo:** «Usamos Codex como apoyo para proponer cambios, revisar código, depurar, escribir pruebas y preparar documentación. Para la interfaz utilizamos guías de diseño y una revisión visual con capturas. Contrastamos los cambios con pruebas y recorridos reales. Qwen es la IA integrada que usa el cliente final; las herramientas de desarrollo no son agentes que ejecuten operaciones de los usuarios en producción».

En esta revisión no se desplegó un sistema autónomo de múltiples agentes. Las herramientas de diseño aportaron criterios, no datos financieros. Yahoo, SEC, Mercado Pago y SMTP son servicios externos con funciones distintas, no «otros modelos de IA». No afirmen que todo el código se escribió manualmente si recibieron ayuda: lo que deben demostrar es que comprenden decisiones, límites y cambios.

## 8. Preguntas de profundidad con respuesta y punto de prueba

| Pregunta del jurado | Respuesta defendible | Muestra |
| --- | --- | --- |
| ¿Dónde está realmente MVVM? | Componentes, hooks de estado/acciones y repositorios. El servidor conserva el negocio financiero | [frontend/src/viewmodels/Architecture.test.jsx:6](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/viewmodels/Architecture.test.jsx:6) |
| ¿Por qué Django llama “View” a algo que devuelve JSON? | Es la entrada del endpoint de la API; en este cliente la vista visual es React. Son contextos distintos del término | [backend/api/views.py:719](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/views.py:719) |
| ¿Qué evita que una respuesta antigua reemplace otra empresa? | La variable `active` de cada efecto; su limpieza invalida la actualización anterior | [frontend/src/viewmodels/useCompanyDashboardViewModel.js:28](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/viewmodels/useCompanyDashboardViewModel.js:28) |
| ¿Por qué validar también en Django? | El navegador se puede omitir. DRF vuelve a validar el payload antes de persistir | [backend/api/serializers.py:54](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/serializers.py:54) |
| ¿La contraseña está cifrada para recuperarla después? | Se guarda un hash con el hasher configurado. La recuperación cambia la contraseña, no recupera el texto anterior | [backend/config/settings.py:89](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/config/settings.py:89) y [backend/api/serializers.py:61](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/serializers.py:61) |
| ¿Qué significa Bearer? | La petición presenta un token de acceso que el servidor verifica; no envía otra vez la contraseña en cada recurso | [frontend/src/services/api.js:17](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/services/api.js:17) |
| ¿Qué ocurre si varias peticiones reciben 401? | Se comparte una renovación y se espera en una cola; hay un único reintento por petición | [frontend/src/services/api.js:26](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/services/api.js:26) |
| ¿Basta borrar el token del navegador para revocarlo? | Borrar el cliente cierra su estado local. La revocación del servidor requiere blacklist y/o la versión de sesión | [frontend/src/services/authService.js:30](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/services/authService.js:30) y [backend/api/authentication.py:8](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/authentication.py:8) |
| ¿Se vuelve administrador cambiando localStorage? | Puede alterar lo que intenta mostrar el cliente, pero no supera el permiso administrativo del backend | [backend/api/user_management.py:41](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/user_management.py:41) |
| ¿Por qué Decimal? | Evita usar aproximaciones binarias en importes y ratios deterministas. Se redondea al presentar y con reglas explícitas | [backend/api/pillars.py:111](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/pillars.py:111) |
| ¿Por qué hay float en la simulación? | Usa logaritmos, exponenciales y generación estocástica para escenarios. Es un cálculo numérico distinto de un importe cobrado | [backend/api/simulations.py:49](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/simulations.py:49) |
| ¿Qué pasa si falta un dato o el divisor es cero? | Se devuelve ausencia y un motivo; no se construye un cero artificial | [backend/api/pillars.py:108](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/pillars.py:108) |
| ¿Altman-Z es una probabilidad? | No. Es el valor de una fórmula y su zona según umbrales de esta versión | [backend/api/views.py:651](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/views.py:651) |
| ¿Quién eligió los pesos de las notas? | La política académica está declarada y versionada. No hay una validación estadística sectorial que debamos fingir | [backend/api/pillar_scoring.py:4](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/pillar_scoring.py:4) |
| ¿Por qué no se pueden comparar dos empresas del mismo año? | El período completo y la metodología también tienen que coincidir | [backend/api/comparison_views.py:15](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/comparison_views.py:15) |
| ¿Los precios son de este instante? | Son cierres importados. La fuente descarta la sesión actual para no presentarla como cierre definitivo | [backend/api/market_provider.py:94](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/market_provider.py:94) |
| ¿La IA hace los cálculos? | El servidor calcula y entrega evidencia; el modelo explica o selecciona contenido según la ruta | [backend/api/assistant_prompts.py:21](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/assistant_prompts.py:21) |
| ¿Temperatura cero elimina alucinaciones? | No. Se complementa con esquema de salida, marcadores, validación, límites y pruebas | [backend/api/assistant_connection.py:32](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/assistant_connection.py:32) y [backend/api/assistant_chat.py:176](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/assistant_chat.py:176) |
| ¿Hay RAG con embeddings o fine-tuning? | No hay evidencia de esas técnicas en este flujo. Se proporciona contexto estructurado desde la base; no deben atribuirle un índice vectorial | [backend/api/assistant_facts.py:78](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/assistant_facts.py:78) |
| ¿Una pregunta equivale siempre a una llamada al modelo? | No. Puede haber saludo sin modelo, caché, clasificación, redacción y una reparación. El cupo del usuario y presupuesto de llamadas son controles distintos | [backend/api/ai_allowance.py:51](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/ai_allowance.py:51) y [backend/api/monitoring_services.py:53](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/monitoring_services.py:53) |
| ¿Qué evita gastar dos veces el último cupo en paralelo? | La reserva se crea dentro de transacción con bloqueo del usuario | [backend/api/ai_allowance.py:54](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/ai_allowance.py:54) |
| ¿Qué pasa si el modelo cae? | La conversación comunica indisponibilidad y conserva la pregunta. Las lecturas calculadas y el PDF sin explicación siguen siendo funciones distintas | [backend/api/assistant_views.py:164](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/assistant_views.py:164) |
| ¿Qué evita activar Pro manipulando la URL de retorno? | El retorno redirige; la acreditación se consulta al proveedor y se valida en el servidor | [backend/api/payment_views.py:72](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/payment_views.py:72) y [backend/api/payments.py:208](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/payments.py:208) |
| ¿Qué evita duplicar una compra al reintentar? | ID de solicitud, restricciones de unicidad, clave idempotente y activación ligada a un comprobante | [backend/api/models.py:124](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/models.py:124) y [backend/api/payments.py:244](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/payments.py:244) |
| ¿El webhook necesita autenticación de usuario? | No usa JWT de usuario, pero exige la firma HMAC y una consulta posterior al proveedor | [backend/api/payment_views.py:47](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/payment_views.py:47) y [backend/api/payments.py:180](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/payments.py:180) |
| ¿Por qué el PDF devuelve 202? | El trabajo queda aceptado en una cola; su estado se consulta antes de descargar | [backend/api/report_views.py:151](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/report_views.py:151) |
| ¿Qué pasa si el worker pierde la base? | Cierra conexiones y reintenta; recupera trabajos abandonados después del umbral configurado. Una caída del servidor no garantiza respuesta inmediata | [backend/api/management/commands/report_worker.py:26](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/management/commands/report_worker.py:26) |
| ¿El hash prueba que el análisis es correcto? | Prueba que se recibió el archivo anunciado. La validez financiera depende de datos, reglas y trazabilidad | [frontend/src/models/sprint3Repository.js:23](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/models/sprint3Repository.js:23) |
| ¿Docker despliega todo? | Este compose solo levanta PostgreSQL y Redis. La web y API local se inician por separado | [docker-compose.yml:3](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/docker-compose.yml:3) |
| ¿Hay demasiados archivos CSS? | Hay capas heredadas y de ajustes. Mantener tokens y comprobar el estilo final es necesario; una futura consolidación reduciría conflictos de especificidad | [frontend/src/components/reports/report-panel.css:1](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/components/reports/report-panel.css:1) |
| ¿Todo el sistema está probado porque pasaron 199 pruebas? | Ese número corresponde a la última suite frontend. No certifica todas las integraciones, Android ni todos los errores de un modelo | [frontend/package.json:11](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/package.json:11) y [docs/REVISION_RECORRIDO_FINDSCORE.md:1](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/docs/REVISION_RECORRIDO_FINDSCORE.md:1) |

## 9. Qué practicar primero

1. Explica el recorrido React → ViewModel → repositorio → API → Django → PostgreSQL, mostrando solo esos archivos.
2. Enseña Altman-Z y una ausencia de datos sin confundir la nota de pilares.
3. Explica JWT, permiso Pro y reserva del cupo como tres controles diferentes.
4. Muestra un PDF generado sin llamar a IA y la comprobación de propiedad del archivo.
5. Practica reconocer el límite de arquitectura respecto a Spring Boot y la diferencia entre el chat Qwen y los análisis heredados.

Durante la exposición muestra el código del repositorio. Mantén cerrados los archivos reales de credenciales, configuraciones privadas, correos y tokens de la sesión. Si no recuerdas un detalle, ubica la función y explica lo que ves; evita inventar una justificación histórica.

## 10. Fragmentos listos para señalar en vivo

### Rutas públicas y privadas

[frontend/src/App.jsx:27](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/App.jsx:27)

Mostrar la separación de rutas; los permisos definitivos siguen en el servidor.

```text
27:         <Route path="/login" element={<Login />} />
28:         <Route path="/register" element={<Register />} />
29:         <Route path="/forgot-password" element={<ForgotPassword />} />
30:         <Route path="/reset-password/:uid/:token" element={<ResetPassword />} />
31:         <Route element={<ProtectedRoute />}>
32:           <Route path="/notifications" element={<NotificationsPage />} />
33:           <Route path="/profile/notifications" element={<NotificationPreferencesPage />} />
34:           <Route path="/dashboard" element={<Dashboard />} />
35:           <Route path="/admin-panel" element={<AdminDashboard />} />
```

### Alta de usuario

[backend/api/serializers.py:61](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/serializers.py:61)

Se elimina la confirmación y se utiliza create_user, que guarda el hash según la configuración.

```text
61:     def create(self, validated_data):
62:         validated_data.pop('password_confirm')
63:         user = User.objects.create_user(**validated_data)
64:         return user
```

### Conexión al chat Qwen

[backend/api/assistant_connection.py:32](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/assistant_connection.py:32)

Modelo, mensajes, esquema JSON y credencial se construyen en el servidor.

```text
32:     payload={'model':settings.ASSISTANT_MODEL,'messages':messages,'temperature':0,'max_tokens':max_tokens,
33:              'stream':False,'chat_template_kwargs':{'enable_thinking':False},
34:              'response_format':{'type':'json_schema','json_schema':{'name':'findscore_response','strict':True,'schema':schema}}}
35:     headers={'Content-Type':'application/json','Accept':'application/json'}
36:     if settings.ASSISTANT_API_KEY:
37:         headers['Authorization']='Bearer '+settings.ASSISTANT_API_KEY
38:     request=urllib.request.Request(base+'/chat/completions',data=json.dumps(payload,ensure_ascii=False).encode(),headers=headers)
```

### Confirmación del pago

[backend/api/payments.py:196](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/payments.py:196)

El resultado del navegador no decide el pago; se cotejan los datos de la operación.

```text
196: def verify_remote(order,data):
197:     try:
198:         if (data['id']!=order.provider_id or not valid_order_id(data['id']) or
199:             data['external_reference']!=str(order.id) or str(data['user_id'])!=order.seller_id or
200:             order.seller_id!=settings.MERCADOPAGO_TEST_SELLER_ID or data['currency']!=order.currency or
201:             data['country_code']!='PER' or data.get('live_mode') is True or
202:             Decimal(str(data['total_amount']))!=order.amount):
203:             raise ValueError()
204:         return data['status'],data.get('status_detail','')
205:     except (KeyError,TypeError,ValueError,ArithmeticError):
206:         raise PaymentUnavailable('La confirmación recibida no corresponde a esta operación de prueba.') from None
```

### Propiedad del PDF

[backend/api/report_views.py:154](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/report_views.py:154)

El filtro incluye user=request.user antes de entregar el estado o los bytes.

```text
154: def own_job(request, job_id, content=False):
155:     rows = ReportJob.objects.all() if content else ReportJob.objects.defer('content', 'snapshot')
156:     job = get_object_or_404(rows, pk=job_id, user=request.user)
157:     authorize(request.user, job.request)
158:     return job
```

### Integridad del archivo

[frontend/src/models/sprint3Repository.js:25](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/frontend/src/models/sprint3Repository.js:25)

Se comprueba el hash y el formato del archivo antes de crear el Blob.

```text
25:     const bytes = new Uint8Array(response.data)
26:     const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), x => x.toString(16).padStart(2, '0')).join('')
27:     if (!String(response.headers['content-type']).includes('application/pdf') || bytes.length !== job.size_bytes
28:       || new TextDecoder().decode(bytes.slice(0, 5)) !== '%PDF-' || hash !== job.content_sha256
29:       || !new TextDecoder().decode(bytes.slice(-1024)).includes('%%EOF')) throw new Error('El PDF no coincide con el archivo anunciado.')
```

### Recuperación de la cola

[backend/api/management/commands/report_worker.py:38](C:/Users/Magal/.codex/.chatgpt-projects/g-p-6acaed37aab8819194a2ca4d4594528c/Integracion_Sprint1/backend/api/management/commands/report_worker.py:38)

Una caída de conexión provoca cierre y reintento; no se borra la cola.

```text
38:                 except (OperationalError, InterfaceError):
39:                     connections.close_all()
40:                     next_recovery = 0
41:                     if not disconnected:
42:                         self.stderr.write('Base local no disponible; se reintentará la conexión sin perder la cola.')
43:                     disconnected = True
44:                     time.sleep(2)
```

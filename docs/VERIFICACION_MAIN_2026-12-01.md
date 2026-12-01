# Verificación de la integración de FINDSCORE en main

## Qué faltaba

La revisión de GitHub del 01/12/2026 encontró `main` en `8703d441`. Ya contenía
las ramas publicadas `Rosales`, `Magallanes`, `sprint-2` y
`magallanes-sprint3-primer-avance`, además de los arreglos de pagos.

Faltaban ocho commits de `magallanes-sprint4`, entre `17c420f` y `442220bb`:
mejoras del asistente y sus validaciones, conversación y seguimiento, fechas y
cifras, recuperación del trabajador de reportes y PDF, recorrido del comparador,
tablas y filtros en pantallas pequeñas y documentación de exposición y defensa.

Se incorporaron mediante una unión que conserva los commits y sus autores. No se
reescribió el historial ni se borraron ramas. También se excluye de Git la caché
local `frontend/.vite/`.

## Trabajo de Angel conservado

`android/` coincide con `origin/main` antes de esta unión (`8703d441`). Se
conservaron los contratos del servidor para Android y los cambios de
`test_android_contracts.py` y `test_android_integration.py`, que fijan el modo por
reglas sin depender de la configuración privada de cada equipo.

Las carpetas antiguas `Rosales` y `Rosales_Sprint1` son versiones locales de
sprints anteriores; no se mezclaron sobre la versión publicada más reciente.
No tienen cambios en archivos seguidos pendientes de guardar. Los archivos no
seguidos de la carpeta antigua son configuración privada, dependencias, base
local y cachés, que se conservaron fuera de la integración.

## Comprobaciones de la versión unificada

- Web: 200 pruebas aprobadas de 200 y compilación de producción correcta.
- Servidor: 931 pruebas aprobadas y 1 omitida. Incluye los contratos Android,
  autenticación, planes, pagos, asistente, cálculos, comparaciones y reportes.
- Las pruebas del servidor usaron PostgreSQL con la base de pruebas
  `test_findscore_payment_tunnel`, cachés en memoria y Redis local en la base 15.
  El primer intento usaba por error el puerto Redis predeterminado 6379; al
  señalar el servicio local de pruebas (56379) la suite completa terminó bien.
- Android: compilación `assembleDebug` correcta y APK generado. Las pruebas
  `testDebugUnitTest` terminaron con 188 aprobadas, 16 omitidas y ningún fallo
  (204 casos en 44 suites). Se usó Java 17. El intento inicial sin red detectó
  una dependencia Firebase faltante; se descargó y la ejecución normal terminó
  correctamente. Las advertencias de SDK y API obsoletas no impidieron compilar.
- Se reinició únicamente la API local para cargar el código integrado. La web
  respondió HTTP 200 y la ruta protegida de planes respondió HTTP 401 sin sesión,
  como corresponde. Se conservaron cuentas y datos.

No se realizaron cobros, envíos reales de correo ni consultas al modelo del
instituto. La prueba que requiere servicios externos reales quedó omitida.
Estas comprobaciones no sustituyen una demostración completa en un teléfono.

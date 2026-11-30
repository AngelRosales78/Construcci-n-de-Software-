# Integración en main: web, servidor y Android

`main` reúne la rama `magallanes-sprint4` (web y servidor de Diego Magallanes) y la rama `Rosales` (app Android de Angel Rosales).

| Parte | Origen | Notas |
|---|---|---|
| `frontend/` | `magallanes-sprint4` | Sin cambios |
| `backend/` | `magallanes-sprint4` | Único servidor (PostgreSQL). Se agregaron dos piezas para Android, abajo |
| `android/` | `Rosales` | FINDSCORE, Manrope y modo oscuro. Se descartó la versión Android de `16a6172` |
| `tools/` | ambas | El arranque de Android usa ahora el servidor compartido |

El servidor local SQLite de Android (`config.android_local`, migraciones propias 0006–0012) no se integra: su historial de migraciones era incompatible.

## Cambios para Android en el servidor

- `POST companies/<ticker>/analysis/`: informe `analysis-v1` con la nota de cada pilar calculada por el servidor. Si `LOCAL_AI_MODEL` está definido, la IA local (Ollama) redacta qué mide cada pilar. Sin IA, o si la respuesta trae cifras, enlaces o pilares mezclados, se entrega el informe por reglas indicado como tal. Usa el monitoreo y los límites de IA del servidor. El `GET` de la web no cambia.
- `GET compare/candidates/`: empresas comparables, con la misma regla que el comparador (`matching-periods-v1`): fechas completas e idénticas del ejercicio y la misma metodología. Requiere Pro.
- Pruebas: `api/test_android_integration.py` (6) y `api/test_android_contracts.py`, actualizada al nuevo `POST`.

## Cambios en Android

- Planes y pagos usan `plans/` y `user/subscription/` (`checkout`, `history`, `receipts`, `cancel`), con `PAYMENT_PROVIDER=legacy_demo`. Los datos de la tarjeta se validan en el teléfono y no se envían. El motivo de cancelación no se envía, porque el servidor no lo admite.
- La suscripción lee `expires_at` como fin del período pagado.

## Arranque

1. Docker Desktop abierto.
2. Primera vez, para cargar los datos de `docs/datos` en PostgreSQL:

   ```powershell
   .\tools\Prepare-AndroidServer.ps1
   ```

   Crea `.env`, fuera de Git, con una clave secreta estable.
3. Teléfono por USB, o `-ServerOnly` sin teléfono:

   ```powershell
   .\tools\Start-AndroidUsb.ps1
   ```

   Inicia PostgreSQL, Redis, Ollama, la API en el puerto 8000, los procesos de reportes PDF y avisos, y el túnel `adb reverse`.
4. Primer administrador: `python tools/run_android_backend.py --grant-admin USUARIO`.

## Datos

Los datos son los de la web: 503 empresas y Altman-Z en 180. Como el comparador exige fechas completas, el par de ejemplo es GOOGL–META, con 4 pilares comparables. MSFT FY2024 tiene los cinco pilares (puntaje 85,25).

## Verificación (30/11/2026)

| Suite | Resultado |
|---|---|
| Servidor (PostgreSQL) | 848 aprobadas y 1 omitida antes de ajustar las 3 pruebas del `POST` anterior; esas 3 y las 6 nuevas aprueban después del ajuste. No se repitió la suite completa |
| Web (Vitest) | 180 de 180 |
| Android JVM | 204: 188 aprobadas, 16 omitidas |
| Emulador contra el servidor unificado | Acceso, Explorar, ficha, informe de MSFT con IA local, planes y comparador |

Las pruebas que usan `fakeredis` necesitan ese paquete (`backend/requirements-test.txt`).

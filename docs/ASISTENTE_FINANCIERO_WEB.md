# Asistente financiero de la web

## Cómo demostrar las seis funciones

1. Abre Microsoft, entra en **Explicación de IA** y selecciona **2024**. Se abre el chat. Escribe «Hola»: responde con un saludo y no muestra indicadores. En **Otras herramientas → Lectura rápida** siguen disponibles las tarjetas de qué destaca, qué merece atención y qué falta conocer.
2. En **Preguntar**, pulsa «¿Cómo están sus deudas?». La respuesta utiliza los indicadores de solvencia de Microsoft y ese ejercicio.
3. Escribe «¿Podrías explicarlo más?». Mantiene el tema anterior y añade un ejemplo identificado como ficticio. Puedes reiniciar la conversación sin cambiar la empresa.
4. En **Otras herramientas → Cambios entre años**, selecciona 2023 y compara con 2024. Los cambios se calculan en el servidor; los porcentajes se expresan en puntos porcentuales. Con referencias anuales normalizadas, como AAPL 2025 frente a 2024, se explica por qué no se declara una comparación contable válida.
5. En **Otras herramientas → Aprender**, abre una lección y responde su pregunta. El servidor comprueba la opción elegida y muestra una explicación. Los ejemplos no son datos de la empresa abierta.
6. En el comparador Pro, selecciona GOOGL y META, ejercicio 2024. Abre **Entiende la comparación** y pide la lectura o escribe una pregunta. Las fechas y versiones del comparador original determinan qué notas se pueden explicar como comparables.

Las preguntas sugeridas y las preguntas libres comparten las mismas comprobaciones. Para mostrar límites, pregunta por causas, predicciones o por una empresa diferente de la abierta: no se inventan noticias ni se usan cifras de una empresa para describir otra.

## Prompt de implementación aplicado

Implementar un asistente comprensible para principiantes, con resumen específico, preguntas sugeridas, explicación de comparaciones, cambios entre ejercicios, tutor y preguntas libres con seguimiento. Usar solamente las cifras y fuentes disponibles, conservar fórmulas y permisos, separar ejemplos ilustrativos de observaciones, mantener la identidad visual y verificar escritorio, celular, teclado, fallos y datos incompatibles. Trabajar en la web y su servidor, preservando los contratos de Android.

## Qué hace la IA y qué comprueba el servidor

El chat web usa la conexión de Open WebUI que Diego ya tenía configurada en OpenCode: **Qwen/Qwen3.6-35B-A3B-FP8**, consultado desde la API de FINDSCORE. No se descarga ese modelo a la laptop. Los endpoints anteriores de análisis conservan Qwen3 1.7B y llama.cpp para no alterar los contratos de Android y reportes.

Primero se identifican los temas dentro del catálogo permitido. Después, el modelo recibe solamente las evidencias de esos temas y redacta uno o dos párrafos breves. Se comprueban estructura, identificadores de evidencia y cifras; se rechazan números nuevos, imágenes, HTML y determinados patrones de recomendaciones. Estas comprobaciones no equivalen a verificar automáticamente todos los matices semánticos del texto generado. Las fuentes y fechas que muestra la web las añade el servidor, no el modelo.

Los saludos, agradecimientos y despedidas habituales tienen respuesta inmediata sin llamar al modelo. Los seguimientos comunes, como «¿y eso qué significa?», recuperan el tema financiero anterior aunque haya un agradecimiento intermedio. Un mensaje ambiguo pide aclaración en lugar de mostrar una tarjeta arbitraria.

Las consultas por otro ejercicio, promedios sectoriales ausentes, Altman-Z no aplicable y comparaciones sin pilares compatibles reciben una explicación directa basada en el contexto, antes de consultar al modelo. Una premisa que atribuye un Altman-Z incorrecto se corrige con la cifra de la ficha. Preguntar si un dato ausente equivale a cero produce una aclaración explícita; no una lista de indicadores que no responde la duda.

El servidor construye las tarjetas desde los cálculos de pilares y el Altman-Z existentes. Sus explicaciones relacionan las cifras reales con interpretaciones acotadas y límites explícitos. Las fechas de Altman-Z se conservan separadas del ejercicio seleccionado. La comprobación de nombres y símbolos conocidos impide responder sobre otra empresa con las cifras del contexto abierto, independientemente de la clasificación del modelo.

La lectura inicial, los cambios y las lecciones funcionan sin llamar a la IA y se identifican como tales. Las consultas a la IA fallidas no se sustituyen por una respuesta que finja haber sido generada por el modelo. La conversación conserva su último resultado y el texto de la pregunta para reintentar.

En el chat, las respuestas se presentan como mensajes. Las cifras detalladas quedan en «Ver cifras y fechas usadas»; las referencias de fecha y los enlaces a fuentes permanecen visibles junto al mensaje. Altman-Z conserva su cierre propio aunque sea distinto del ejercicio seleccionado. Enter envía y Mayús+Enter añade otra línea. «Detener espera» cancela la espera del navegador, conserva el borrador y descarta una respuesta tardía; no promete interrumpir la inferencia que ya se esté ejecutando en el servidor.

El panel lateral mantiene el cuadro de escritura visible y desplaza solamente la conversación. La bienvenida ofrece tres preguntas sugeridas; las herramientas secundarias quedan en una barra compacta. Los mensajes usan ancho de lectura limitado y agrupan las fechas compartidas para evitar repetirlas por cada indicador. Se conservan los colores, las fuentes tipográficas y la preferencia de movimiento reducido de FINDSCORE.

## Conexión y credenciales

`tools/Configure-Assistant-From-OpenCode.ps1` reutiliza el proveedor Open WebUI seleccionado en la configuración del usuario. Guarda la conexión y la clave cifrada con la cuenta de Windows en `../presentation_runtime_sprint3/assistant-provider.xml`, fuera de Git. No modifica OpenCode ni publica la dirección privada. `Load-Assistant-Provider.ps1` carga las variables del servidor al iniciar o reiniciar la API.

En otro entorno se pueden proporcionar `ASSISTANT_API_BASE_URL`, `ASSISTANT_MODEL` y `ASSISTANT_API_KEY` directamente al proceso de la API. Ninguna de estas claves se envía al navegador. El cliente HTTP no sigue redirecciones con la credencial. Si no se configura la nueva conexión, se conserva la ruta local anterior; si una conexión configurada falla, el chat informa el fallo sin simular una respuesta del modelo. La laptop debe poder acceder al servidor de Open WebUI de la red.

## Contratos y módulos

| Ruta | Uso |
| --- | --- |
| `GET /api/v1/companies/{ticker}/assistant/?fiscal_year=2024` | Lectura, referencias, años, preguntas sugeridas y lecciones disponibles. |
| `POST /api/v1/companies/{ticker}/assistant/` | Acciones `summary`, `question`, `changes`, `learn`. |
| `GET/POST /api/v1/compare/assistant/` | Contexto `a`, `b`, `fiscal_year`; explicación y preguntas con acceso Pro. |

Contrato: `evidence-assistant-v1`. Los endpoints anteriores de análisis se mantienen para Android y los reportes. No hay migraciones ni cambios de fórmulas.

- `assistant_facts.py`: cifras, interpretaciones, fuentes y diferencias calculadas con Decimal.
- `assistant_context.py`: comprobación independiente de empresas mencionadas.
- `assistant_guards.py`: ejercicios, datos ausentes, promedio sectorial, aplicabilidad y premisas que contradicen la evidencia.
- `assistant_provider.py`: selección de temas mediante el proveedor configurado; conserva la conexión local anterior cuando no hay otra configurada.
- `assistant_connection.py`: conexión del servidor con Open WebUI, límites de respuesta, tiempo de espera y registro del modelo y tokens observados.
- `assistant_chat.py`: saludos, seguimiento y redacción con evidencias; validación del resultado y caché por usuario, modelo, pregunta, contexto y referencias.
- `assistant_prompts.py`: prompt experto versionado para explicaciones simples o técnicas. La versión completa se puede leer en `PROMPT_EXPERTO_FINDSCORE.md`.
- `assistant_lessons.py`: ejemplos y ejercicios revisados, separados de los datos financieros.
- `assistant_views.py`: autenticación, acceso Pro, validación de entradas y límites de consultas.
- En la web se conserva la separación entre componente, ViewModel y repositorio.

El historial permanece en memoria del navegador y se reinicia al cambiar empresa o ejercicio. El servidor recibe como máximo las preguntas y temas de cuatro turnos anteriores; no recibe respuestas redactadas por el cliente como si fueran evidencias. No se crea un historial persistente en la base de datos; las respuestas pueden mantenerse cinco minutos en la caché del servidor. Los límites y el registro interno de uso se mantienen activos. El registro distingue el modelo real de cada llamada y no aplica al nuevo modelo una tarifa asignada al anterior.

Las preguntas habituales y los seguimientos inequívocos evitan la clasificación mediante IA. Las preguntas complejas mantienen el clasificador. El resumen reserva espacio para señales favorables, señales de atención y datos ausentes antes de completar su máximo de cinco evidencias. La caché del redactor depende de las evidencias usadas, sin invalidarse por precios ajenos a la respuesta.

El redactor recibe las cifras y fechas como marcadores; el servidor rellena los valores de las evidencias citadas. Los números escritos por el modelo fuera de esos espacios no se aceptan. Si la redacción falla la validación, hay una única corrección; un segundo rechazo ofrece interpretaciones del servidor con `generation_mode=rules`. La web lo identifica como «Lectura de indicadores» y no descuenta una consulta diaria. Esto reduce errores de cifras y algunas afirmaciones engañosas, pero no demuestra la corrección semántica de cualquier frase. Los fallos de conexión siguen informándose sin simular una respuesta del proveedor.

La prueba optativa `tools/verify_assistant_conversation.py` usa una cuenta QA indicada en un archivo privado y guarda únicamente preguntas, respuestas, tiempos y referencias. Las respuestas nuevas sí consumen el cupo normal de esa cuenta; no debe ejecutarse con la cuenta personal del presentador. Incluye saludos con errores, deudas, seguimiento, Altman-Z, resumen, datos faltantes, causas, consejo de inversión, instrucciones maliciosas, otra empresa, otro año y caché.

## Verificación

La suite general del servidor aprobó 836 pruebas y omitió una comprobación opcional de servicios externos. Tras añadir la aclaración sobre datos ausentes y reforzar la comprobación de fechas, la comprobación final de los módulos afectados aprobó 67 pruebas. La suite completa de la web aprobó 165 pruebas, incluidas las del saludo sin tarjetas, detener y descartar una respuesta tardía, y el cierre propio de Altman-Z visible fuera del desplegable de cifras. La compilación final también pasó.

`tools/verify_assistant_chat.cjs` comprueba la conexión real con Qwen3.6, saludos, seguimiento, mensajes ambiguos, fuentes, detener, errores, reinicio y chat lateral. Guarda capturas en `../output/assistant-chat/`. `tools/verify_financial_assistant.cjs` recorre deudas, liquidez, Altman-Z, datos faltantes, causas, tutor, diferencias entre ejercicios y comparación, en 360–1440 px; sus evidencias quedan en `../output/financial-assistant/`. No se versionan credenciales ni conversaciones de prueba.

`tools/verify_assistant_matrix.cjs --after` ejecuta 31 preguntas reales con las cuentas locales autorizadas: conversación, errores de escritura, seguimiento, liquidez, Altman-Z, fechas, datos ausentes, otra empresa, consejos personales, instrucciones ajenas y comparaciones. El resultado final aprobó las 31 comprobaciones y se revisó el contenido de las respuestas. Guarda los resultados locales en `../output/assistant-matrix/results-after.json`. No necesita saltarse los límites de consultas. Los errores de tiempo de espera, credenciales rechazadas, JSON inválido, respuesta incompleta y tamaño excesivo se simulan en pruebas del servidor; no se presentan como pruebas de fallos reales del proveedor. El recorrido del navegador comprueba el cuadro de escritura visible y la ausencia de desbordamiento horizontal entre 320 y 1440 px, además de cierre con Escape y movimiento reducido.

## Free, Pro y administración de consultas

Free incluye 5 respuestas nuevas de IA por día; Pro incluye 50. Los valores se editan en **Administración → Límites de IA por plan**. El contador se muestra junto al cuadro de escritura y en **Mi suscripción**. El cambio de plan se determina desde el servidor, incluida su vigencia; no se acepta un plan enviado por el navegador. El comparador y su informe continúan como funciones Pro.

Una respuesta nueva, validada, consume una consulta aunque requiera dos llamadas al modelo. Los saludos, límites explicados sin IA, fallos y resultados recuperados de caché no descuentan. Las consultas se renuevan a medianoche de America/Lima. Cambiar de empresa, cerrar sesión, abrir otra pestaña, reiniciar el chat o reiniciar el servidor no reinicia el contador. Si Pro vence, se aplica el límite Free al consumo acumulado de ese día.

`AIPlanPolicy` guarda límites y versión; `AIInteraction` guarda reservas y respuestas completadas por cuenta y día. La primera llamada al modelo reserva una consulta bajo bloqueo de la cuenta en PostgreSQL. Las llamadas posteriores de esa misma petición comparten la reserva; la validación exitosa la completa y un fallo la libera. Las reservas pendientes expiran a los diez minutos si el proceso se interrumpe. El mismo bloqueo se utiliza al completar o liberar, para evitar lecturas inconsistentes entre solicitudes simultáneas. Los límites por minuto y el presupuesto general por proveedor siguen actuando de forma independiente. Las respuestas de análisis individual y conclusiones comparativas también pasan por este control; descargar un reporte ya preparado no es otra generación.

`GET /api/v1/user/ai-usage/` devuelve el saldo propio. `GET/PATCH /api/v1/admin/monitoring/ai-limits/` permite revisar y cambiar límites solo con permisos administrativos, control de versión y registro del cambio. La API responde con código `ai_daily_limit` y el saldo al agotarse el cupo diario. La web conserva el borrador y distingue este caso de un límite general o por minuto.

El administrador tiene accesos visibles en la cabecera y una sección propia del menú, con destinos descritos para usuarios, empresas, límites y actividad. Los títulos mantienen Bitter con peso 500 y tamaños más contenidos. `usePageMotion` revela elementos al entrar en pantalla; los cambios de sección, el estado Altman-Z y los enlaces tienen animación perceptible, con respeto de movimiento reducido. `tools/preview_typography.cjs` genera una comparación de la misma ficha con Bitter 650, Bitter 500 e IBM Plex Sans 500. `tools/Resume-Platform.ps1` reanuda la base y la web conservando cuentas y datos; el inicio habitual lo utiliza cuando ya existe el entorno.

### Precio, pago y preferencia de animaciones

Pro se presenta a S/ 9,90 por 30 días, usando el importe y la duración entregados por la API. Las tarjetas muestran las cuotas Free/Pro y el usuario puede revisar el resumen antes de preparar una operación. Si Mercado Pago no está listo, la revisión permanece disponible pero el botón final está desactivado; no se activa Pro. La indicación «Entorno de pruebas · Sin cobros reales» aparece una sola vez. Se conserva la verificación del proveedor y la reutilización del identificador en reintentos. No se han habilitado cobros reales ni se han cambiado las credenciales de pago.

El selector **Animaciones** permite elegir Automáticas, Activadas o Reducidas en acceso y en el pie de la aplicación. Automáticas respeta la preferencia del sistema; Activadas es una elección explícita para FINDSCORE y no cambia Windows. La preferencia se guarda en este navegador. La hoja de movimiento utiliza el modo efectivo y contempla ratón conectado en equipos táctiles mediante `any-hover` y `any-pointer`. Se añadieron efectos de cursor a tarjetas de planes y botones de suscripción, que antes no estaban cubiertos.

La revisión de la ventana personal de Chrome se detuvo porque el control de interfaz no pudo verificar su URL. No se afirma una validación visual nueva de ese perfil. Las pruebas automatizadas de componentes verifican cambios de preferencia, respuesta al sistema, persistencia opcional, precio del servidor, paso de revisión y bloqueo del pago cuando no está conectado. La compilación final se comprueba por separado.

La suite completa de la web aprobó 171 pruebas. Tras añadir la comprobación de importe dinámico y resumen de pago, los módulos afectados aprobaron 13 pruebas; la compilación también pasó. La consulta de configuración confirmó PEN 9.90, 30 días, cuotas 5/50 y pago de prueba todavía no conectado. No se creó ninguna operación de pago durante esa consulta.

La comprobación general del servidor aprobó 842 pruebas y omitió una comprobación opcional. La comprobación final de cuotas, concurrencia, asistente y suscripciones aprobó 88 pruebas; incluye cuatro solicitudes simultáneas con una consulta disponible, vencimiento de Pro y fallo del proveedor. La web aprobó 168 pruebas y la compilación pasó. `verify_pro_admin_motion.cjs` comprueba el guardado administrativo real, saldo Pro, error diario simulado, borrador conservado, animaciones, movimiento reducido y vistas de 320–1440 px. Las evidencias y el video quedan fuera de Git, en `../output/typography-and-pro/`.

En la comprobación de conexión del 29 de noviembre de 2026, Open WebUI no respondió dentro del tiempo de espera. La consulta real devolvió 503 y no descontó el cupo; el saludo siguió funcionando. Esto comprueba el tratamiento del fallo, no una respuesta exitosa del modelo. La conexión de Qwen debe estar disponible para generar nuevas explicaciones.

## Límites de interpretación

### Lectura y envío del chat · 30 de noviembre de 2026

Los accesos contextuales preparan la pregunta como borrador: abrir el asistente no la envía ni consume consultas. El usuario puede editarla y pulsar Enviar. Una respuesta nueva se sitúa por su comienzo, en vez de desplazar el historial hasta sus fuentes finales; si el usuario está leyendo mensajes anteriores durante la espera, se conserva su posición. En pantallas estrechas las cuatro herramientas comparten una fila y Reiniciar está junto al formulario, dejando más espacio a la conversación.

La comprobación del chat y su lanzador aprobó 17 pruebas; la compilación de la web también pasó. Se comprobó una generación nueva con Qwen conectado y otra pregunta nueva desde el navegador. Abrir el chat conservó el saldo de la cuenta QA, enviar una nueva respuesta válida descontó una consulta y el comienzo de la respuesta quedó visible en una conversación de 287 píxeles de alto. Las capturas y la lectura de posición se guardaron fuera de Git, en `../output/chat-reading-fix/`. Esta comprobación valida el flujo de lectura y envío; no certifica cada matiz financiero del texto del modelo.

La revisión posterior detectó una afirmación incorrecta de Qwen sobre la prueba ácida: presentaba sus recursos agregados como liquidez inmediata pese a incluir cuentas por cobrar. Se reforzaron el prompt y la validación de ese indicador para rechazar ese tipo de afirmación, incluso si va seguida de una salvedad contradictoria. Se conservan las definiciones que niegan explícitamente que los derechos de cobro sean efectivo. La prueba nueva con Qwen respondió en 2,81 segundos, sin caché, aclarando que las cuentas por cobrar no son dinero disponible al instante. Las 122 pruebas del asistente, sus límites y sus guardas pasaron. Son comprobaciones finitas: no certifican la corrección semántica de cualquier respuesta futura.

- No es un chat de propósito general ni consulta noticias o precios en vivo.
- Una interpretación académica no acredita solvencia ni permite recomendar una inversión.
- Los cambios numéricos no demuestran sus causas; los periodos incompatibles no producen diferencias.
- Un ejemplo educativo no sustituye datos faltantes. La disponibilidad financiera del catálogo permanece intacta.
- El modelo puede interpretar mal una pregunta o redactar un matiz impreciso. Los identificadores permitidos, la comprobación de cifras y la consulta de fuentes reducen ese riesgo; se puede reformular la pregunta y contrastar la evidencia.

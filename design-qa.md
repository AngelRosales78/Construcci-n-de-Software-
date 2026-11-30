# FINDSCORE · Comprobación del movimiento

final result: passed

## Recorrido simulado de primera visita · comparador, precios y administración

Se actuó como una persona que empieza a leer empresas: identificar una empresa, entender la clasificación, explorar un precio histórico, intentar una comparación y encontrar información por revisar. Es una evaluación simulada del asistente, no un estudio con un participante humano. Las capturas antes/después pertenecen a esta revisión, en sesiones locales de Chrome con las mismas cuentas y rutas.

| Paso | Duda observada | Resultado |
|---|---|---|
| 1. Inicio y empresa | ¿Por dónde empiezo? ¿La clasificación es una nota sobre diez? | La guía visible y el contexto del balance ya proporcionan orientación. Se conservaron. Evidencia `before/01-inicio.png` y `02-empresa.png`. |
| 2. Precios | ¿Qué representan los ejes? ¿El cambio corresponde a todo el rango o al zoom? | Se añadieron resumen de extremos con fechas, explicación de los ejes, variación histórica acotada al rango, controles de fecha y restablecer vista. Evidencia `after/03-precios.png` y `04-precios-6m.png`. |
| 3. Comparación | ¿Por qué aparecen dos notas si dice que no son comparables? ¿Qué significa FY? | Se explicó la compatibilidad por área, se agruparon causas y se sustituyó FY en la cabecera por Balance de. La tabla completa permanece disponible. Evidencia `after/07-diferencias.png`. |
| 4. Administración | ¿Qué reviso primero entre todas las filas? | Filtros de pendientes calculados sobre la página cargada, con alcance explícito y etiquetas en cada empresa. Evidencia `after/09-pendientes.png`. |
| 5. IA | ¿Responde el modelo desde casa? | Prueba aplazada por indicación del usuario. No se llamó al proveedor, no se cambió su conexión y los recorridos registran cero envíos al asistente. |

Los archivos están en `../output/beginner-walkthrough/`. Se abrieron e inspeccionaron las capturas guardadas de precios, resultados, pendientes y vistas a 390 px. Se comprobó distribución a 1440/1280/768/390/320 px; las tablas conservan su desplazamiento interno. Esto no acredita conformidad completa de accesibilidad.

El caso AAPL/MSFT de 2024 mantiene 0 de 5 pilares comparables; no se forzaron notas ni compatibilidad. Una segunda selección real, GOOGL/META de 2024, permitió 4 de 5 áreas; se verificó la presentación de diferencias y del área no comparable. Captura `comparacion-googl-meta.png` y resultado `chart-stress-after.json`.

Durante el recorrido se reprodujo un fallo intermitente de Highcharts: al cambiar el rango, un frame intentaba redimensionar una instancia destruida. Se corrigió comprobando carga, contenido y conexión de los contenedores antes del reflow. El caso reprodujo 4 errores en 12 ciclos antes del arreglo; `tools/verify_chart_lifecycle.cjs` completó los 12 ciclos después sin errores, incluyendo cambios de rango, sesiones y tamaño.

Validación final: 180 pruebas web aprobadas y compilación de producción correcta. Pruebas añadidas para variaciones con ceros/ausencias/monedas distintas, comparación incompatible, filtro administrativo local y recuperación de errores de historial. `tools/verify_beginner_walkthrough.cjs --after` aprobó los controles y no registró errores ni envíos al asistente. Los tests unitarios del chat usan dobles locales; no prueban la respuesta real del modelo del instituto. No se editaron Android, proveedores, backend, balances, precios o suscripciones.

## Claridad y primera lectura

Se mejoró el recorrido existente para personas que empiezan. Inicio presenta tres pasos visibles, recientes usa nombres y logos legibles, el catálogo muestra «Ver ficha» y la empresa presenta su negocio antes del puntaje. El extracto proviene de la reseña cargada y permite abrir el contenido completo. No se han añadido cifras, descripciones ni clasificaciones financieras.

El nuevo control Movimiento muestra su estado y explica cuando Automáticas recibe reducción del sistema. El usuario puede elegir y ejecutar una vista previa; la interfaz no fuerza una preferencia nueva. En las pantallas pequeñas está en el menú lateral. Escape cierra primero los ajustes y después el menú; los controles visibles participan en el recorrido del teclado.

Las herramientas del asistente quedaron visibles sin el paso «Otras herramientas». Se conserva el contexto, los límites y las fuentes. Se corrigió el desplazamiento automático de una conversación vacía, que recortaba la bienvenida en el teléfono, y se compactaron sus adornos para dar espacio a las preguntas y el editor.

Validación: 173 pruebas web aprobadas; tras el último ajuste funcional se repitieron las 15 pruebas de chat/movimiento y pasaron. `tools/verify_clarity_journey.cjs` pasó en una sesión nueva de Google Chrome: selección explícita conservada al recargar, preferencia del sistema respetada, vista previa, foco de la guía y negocio, herramientas visibles, siete anchos de pantalla y cabecera administrativa a seis anchos. Sin errores de página ni preguntas enviadas al modelo. Los selectores de los dos recorridos anteriores de IA se adaptaron a la nueva navegación; no se ejecutaron sus consultas remotas.

Las capturas de `../output/clarity-journey/` se guardaron y revisaron. Tras compactar el chat se comprobó además a 390 × 900 y 320 × 640 px: bienvenida desde el principio, editor dentro de la pantalla y tres sugerencias completas visibles a 390 × 900. En pantallas más cortas se conserva el historial desplazable. Compilación final de producción aprobada. Esta comprobación no equivale a una auditoría completa de accesibilidad ni a validar respuestas del proveedor remoto.

## Interfaz web completa · FINDSCORE

Se extendió la dirección existente a acceso, registro, recuperación, inicio, catálogo, ficha y pestañas, conversación IA, comparador, favoritos, alertas y preferencias, perfil, planes y administración. Se conserva la paleta bosque/crema/salvia/terracota. Se usan fuentes ya alojadas: Bitter para títulos editoriales, Plex Sans para interfaz y Plex Mono para datos. `PageHeading` da una jerarquía común a las secciones; `interface.css` reúne el acabado final.

Administración incorpora una portada con los totales reales del servicio, destinos con iconos, tablas y formularios legibles y estados de navegación exclusivos. El asistente distingue mensajes propios y respuestas, mantiene el editor anclado en el panel y muestra las consultas restantes con una barra derivada de datos reales. El asistente integrado en la ficha también conserva su bienvenida y conversación; su carga asíncrona se comprobó después de esperar al formulario.

### Evidencia visual e interacción

- Antes y después: `../output/interface-system/before/` y `after/`, Chrome local nuevo, 1440 × 1000 px, densidad 1 y mismas rutas/cuentas. Se guardaron e inspeccionaron capturas de inicio, acceso, planes, perfil, asistente, administración y sus vistas pequeñas. No se reutiliza el perfil personal de Chrome.
- Recorrido general: `tools/verify_interface_system.cjs --after`. Aprobadas las comprobaciones de distribución a 1440/768/390/320 px, editor IA dentro del panel, saludo conversacional, hover real y movimiento reducido. 35 capturas registradas y ningún error de página. Se comprobaron además las tres pestañas de empresa y el comparador con selección a 1440 y 390 px.
- Acceso, registro y recuperación: `tools/verify_auth_design.cjs`, ahora en Chrome. 21 combinaciones de pantalla, campos legibles, validación, mostrar/ocultar contraseña y movimiento reducido; cero envíos de formularios al servidor durante esta revisión.
- Demostración breve: `tools/record_interface_motion.cjs`. Destino administrativo elevado 8 px, icono inclinado, sector elevado 7 px e imagen ampliada 1,065; apertura del asistente y estados de botones. Vídeo: `../output/interface-system/demo/FINDSCORE-recorrido.webm`. Las capturas estáticas no sustituyen estas mediciones del movimiento.

Se corrigieron durante la revisión el contraste del título sobre la portada administrativa, la doble selección visual del menú, el espacio de la nota lateral y un desbordamiento inferior a un píxel de la cabecera a 320 px. En esa anchura se simplifica la cabecera y el título completo permanece en el contenido. Las mediciones de registro esperan a que termine la entrada animada para comparar las filas.

### Validación y límites

172 pruebas web aprobadas. Tras los últimos ajustes de catálogo administrativo y cuota visual se repitieron las 9 pruebas afectadas y pasaron. Compilación de producción final comprobada. Sin dependencias nuevas de animación ni fuentes externas añadidas. No se editaron Android, backend, datos financieros ni proveedores de IA. No se guardaron cambios de cuentas, límites o pagos durante el recorrido. No se afirma una auditoría completa de accesibilidad ni una validación de cobros o respuestas financieras remotas.

## Primera pasada con UI UX Pro Max

Se instaló y consultó la skill solicitada. Las recomendaciones automáticas de tema oscuro, paleta y fuentes se descartaron por no encajar con el producto. Los criterios adaptados están en `design-system/findscore/MASTER.md`.

Aplicación acotada al catálogo: cabecera con acento de marca, controles agrupados, accesos de sector con subrayado animado, total contextual junto a los resultados y selectores completos en móvil. Se conserva la identidad cromática, la fuente del catálogo, la información sobre cobertura y los datos existentes.

Comprobación final en una sesión local nueva de Chrome: navegación, orden, sector, retorno desde ficha, movimiento reducido/activado y ausencia de desbordamiento a 1440/768/390/320 px. Capturas guardadas e inspeccionadas en `../output/technology-catalog/`; `before-hover.png` corresponde al estado anterior a esta pasada y `catalog-1440.png`, `catalog-390.png`, `catalog-320.png` al resultado. Sin errores de página. Aprobadas las 15 pruebas de búsqueda y la compilación final. No se afirma una auditoría completa de accesibilidad ni un rediseño de las demás pantallas.

## Catálogo de Tecnología · 30 de noviembre de 2026

Ruta revisada: `/search?sector=technology`, en una sesión local de Google Chrome. Se conserva el catálogo funcional; la tipografía del catálogo cambia a IBM Plex Sans y las cifras a IBM Plex Mono. La marca y las otras pantallas mantienen sus familias anteriores.

1. Cabecera y filtros — comprobados. El sector aparece en el título; se compacta el espacio previo a los resultados y el selector de animaciones queda junto al buscador. Búsqueda, orden, cambio de sector y retorno desde la ficha conservan el estado.
2. Filas de empresas — comprobadas. El hover previo ya desplazaba 7 px, pero era discreto. El nuevo estado desplaza 6 px y añade fondo, franja lateral, sombra y movimiento de la flecha. Se comprobó el estilo calculado y se inspeccionaron las capturas guardadas.
3. Movimiento reducido — comprobado. La selección Reducidas elimina la transformación. Activadas permite movimiento explícito aunque el sistema solicite reducción. El modo automático continúa respetando el sistema.
4. Diseño adaptable — comprobado a 1440, 768, 390 y 320 px, sin desbordamiento horizontal. Se corrigieron la superposición de los controles de cabecera y la distribución de cifras en móvil. Estas comprobaciones no equivalen a una auditoría completa de accesibilidad.

La suite web aprobó 172 pruebas y la compilación final pasó. `tools/verify_technology_catalog.cjs --after` registra fuentes, estados y navegación. Capturas, informes y grabación se guardan fuera de Git en `../output/technology-catalog/`, incluyendo `before-hover.png`, `after-hover.png`, `catalog-1440.png`, `catalog-320.png` y `after-chrome.webm`. El perfil personal de Chrome no se modifica; la comprobación utiliza una sesión de revisión.

## Registro de la revisión anterior

## Referencia y alcance

Se conserva la interfaz existente y se mejora su respuesta al cursor y la entrada de Inicio y del asistente. No se crea un producto ni un diseño alternativo. Las capturas de referencia se obtuvieron antes de esta modificación, en la misma sesión de revisión.

- Fuente visual: `../output/findscore-motion/before/`.
- Implementación: `../output/findscore-motion/after/`.
- Comparación: `02-boton-hover.png`, `04-empresa-hover.png` y `06-asistente.png`, abiertos juntos en la misma entrada de comparación visual.
- Ventana y capturas: 1440 × 1000 px, densidad 1; misma cuenta, rutas, contenido y estados de cursor/apertura. Sin normalización de densidad.
- Vista táctil adicional: 390 × 1000 px, sin efectos exclusivos de ratón.

## Revisión visual

1. Inicio y botón: Bitter, tamaños, saltos de línea, colores y espaciado se conservan. El botón tiene sombra y elevación de 2 px al pasar el cursor; no desplaza el buscador.
2. Sectores y empresas: contenedor completo con borde y profundidad, sin separación del botón de favoritos. Las etiquetas y valores siguen visibles; los logos y fotografías son los recursos existentes.
3. Ficha y asistente: se conserva el contenido financiero y el panel abierto tiene la misma composición. La apertura se prolonga a 360 ms para hacer visible la transición; no altera el tiempo de la respuesta de IA.

Se comprobaron las cinco superficies: tipografía, distribución, colores, calidad de recursos y texto. No se detectó deriva de composición en las capturas comparadas. Las capturas completas permiten leer controles, etiquetas y valores; no fue necesario recortar otra región. Las imágenes estáticas no demuestran la duración: se complementan con el vídeo y comprobaciones de transformaciones reales.

## Incidencia corregida

- P2: la animación de entrada retenía `transform` al finalizar e impedía la elevación del contenedor. Se cambió su relleno a `backwards`; la comprobación posterior midió una elevación de 4 px y el retorno sin alterar la distribución. Evidencia: `after/04-empresa-hover.png` y `after/resultado.json`.

## Interacción y límites

Se verificaron cursor, apertura/cierre del asistente, Escape, retorno del foco, movimiento reducido y ausencia de desbordamiento en móvil. No se realizaron cobros ni se modificaron datos financieros. El recorrido no envía preguntas a la IA y no mide su latencia. No se afirma conformidad completa de accesibilidad.

Comprobación funcional: 162 pruebas de frontend y recorrido general de FINDSCORE sin errores de página. El archivo de vídeo está fuera de Git: `../output/findscore-motion/after/FINDSCORE-animaciones.webm`.

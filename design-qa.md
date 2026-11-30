# FINDSCORE · Comprobación del movimiento

final result: passed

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

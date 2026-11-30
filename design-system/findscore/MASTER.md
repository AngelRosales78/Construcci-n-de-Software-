# FINDSCORE · Criterios de interfaz

## Dirección

Una mesa de investigación clara, con carácter editorial. El objetivo es que una persona que empieza pueda encontrar una empresa, entender la información disponible y reconocer su siguiente acción. Mejorar la composición existente; evitar otra plantilla genérica y cambios sucesivos de fuentes.

## Identidad que se conserva

- Bosque `#203b2f`: marca, navegación, texto y acción principal.
- Crema `#f4f1e8`: lienzo.
- Papel `#fffdf8`: controles y superficies de trabajo.
- Salvia `#e9ede1`: estados y énfasis suave.
- Terracota `#99472f`: acentos y selección, con texto que también indique el estado.
- Usar las variables de identidad existentes. No introducir una segunda paleta, efectos neón, degradados decorativos ni un tema oscuro por una recomendación automática.
- Bitter para títulos editoriales, IBM Plex Sans para la interfaz e IBM Plex Mono para cifras. Se aprovechan las familias ya alojadas en la aplicación, sin añadir descargas de fuentes.

## Composición y detalles

1. Cabecera breve con un acento vertical; buscador reconocible y próximo al título.
2. Agrupar los controles relacionados en una superficie de trabajo. Evitar una tarjeta para cada frase, etiquetas repetidas y adornos sin función.
3. Separar filtros de resultados. Colocar el total real junto al título de resultados y anunciar sus cambios sin desplazar el foco.
4. Usar líneas, alineación, proporciones y espacio para crear jerarquía. Los datos tienen más importancia que el contenedor.
5. Conservar logos e imágenes existentes. No inventar gráficos, puntajes, medias sectoriales, testimonios ni cifras para decorar.
6. Indicar disponibilidad, fechas y fuentes. Una ausencia de datos no debe parecer una valoración financiera negativa.

## Movimiento

- Sectores: subrayado de 260 ms que refuerza selección/hover; la selección también se expresa con `aria-pressed`.
- Filas: conservar la elevación, franja lateral y flecha del sistema de movimiento existente.
- Animar transformaciones y opacidad; no mover el contenido vecino ni retrasar una acción para reproducir una animación.
- `Automáticas` respeta la preferencia del sistema. `Reducidas` elimina el movimiento. Ninguna función depende del hover.
- Conservar foco visible y objetivos cómodos. En pantallas pequeñas, selectores completos sustituyen a los accesos rápidos.

## Uso de UI UX Pro Max

Fuente: https://github.com/nextlevelbuilder/ui-ux-pro-max-skill

Instalada localmente como `ui-ux-pro-max`. Es una herramienta de consulta de criterios de diseño para el asistente; no añade un proveedor de IA ni scripts de terceros al navegador de FINDSCORE.

Se consultaron `financial education editorial dashboard` y, como ajuste, `educational content editorial` con `--design-system`. La primera propuesta (Enterprise Gateway / OLED) no encajaba. La segunda aportó principios de retícula y jerarquía de Minimalism & Swiss Style, pero su recorrido narrativo, paleta y combinación tipográfica tampoco se trasladaron al producto. No se encontró una propuesta completa adecuada: esta dirección es una adaptación al producto y a las preferencias del usuario, no una copia del resultado automático.

Las consultas `hover motion feedback --domain ux` y `semantic keyboard interaction --stack react` sí devolvieron reglas aplicables: respuesta visual, alternativa táctil, movimiento reducido y controles semánticos. React está confirmado en package.json (18.x); no se importaron recomendaciones exclusivas de React 19.

## Alcance y comprobación

Aplicación extendida a toda la web: acceso, registro y recuperación, inicio, catálogo, ficha de empresa y sus pestañas, asistente en panel y en ficha, comparador, favoritos, avisos y preferencias, perfil, planes y revisión de pago, administración de usuarios, empresas y monitoreo.

`interface.css` consolida el acabado común después de las hojas existentes; los componentes mantienen sus funciones y sus estilos de distribución. `PageHeading` unifica títulos, introducciones e iconos. Administración usa totales reales del resumen existente. Las consultas disponibles de IA se representan también con una barra derivada de la respuesta actual del servidor.

Entradas de página (560 ms), panel IA (540 ms), icono de bienvenida y preguntas escalonadas, elevación de destinos administrativos (8 px), zoom de fotografías (1,065), desplazamiento de flechas y brillo de botones al pasar el cursor. Son efectos finitos y reversibles, sin bucles decorativos. El foco del teclado cancela la entrada de una sección para mantener accesibles sus controles. Las elecciones Automáticas/Activadas/Reducidas siguen funcionando.

Revisar en Chrome local: filtros, búsqueda, favoritos, navegación a la ficha y retorno, foco, tamaños 1440/768/390/320 px y preferencia de movimiento. Probar la compilación y los controles afectados. No cambiar datos, pagos, modelos de IA ni Android como parte de una mejora visual.

## Recorrido para personas que empiezan

- Inicio: una búsqueda principal y un recorrido visible de negocio → balance → pregunta. El acceso «Soy nuevo» lleva el foco a esa sección; no abre una segunda explicación superpuesta ni obliga a seguir el orden.
- Recientes: logos existentes, nombres legibles y fecha breve en hora de Lima. La fecha completa se conserva en `time` y su título.
- Catálogo: texto visible «Ver ficha», además de la flecha. El tamaño en bolsa, PER y ROE continúan disponibles; la ficha aporta sus explicaciones y fechas.
- Empresa: antes de la clasificación se muestra un extracto de la reseña existente. Un acceso abre el negocio completo y lleva allí el foco. No se genera ni completa la descripción con IA.
- Asistente: Preguntar, Lectura rápida, Cambios entre años y Aprender permanecen visibles. La comparación conserva solo las herramientas compatibles. La primera parte de una respuesta tiene mayor jerarquía, sin alterar su texto ni sus fuentes.
- Movimiento: estado y vista previa accesibles en la cabecera grande y en el menú lateral de pantallas pequeñas. Automáticas mantiene la preferencia del sistema; el usuario decide si activa los efectos para FINDSCORE.
- En móvil se acorta la bienvenida decorativa del chat, manteniendo instrucciones, herramientas, sugerencias y editor. El historial solo se desplaza hacia el final cuando hay una pregunta o respuesta, no cuando aparece la bienvenida.

## Leer diferencias, precios y pendientes

- Comparador: usar «Año del balance» y «Balance de…»; explicar que la consulta se hace al completar la selección. La lectura por área presenta significado, compatibilidad y notas válidas. Una mayor puntuación no equivale a una recomendación de compra. No dibujar una diferencia entre períodos incompatibles; agrupar las causas comunes y conservar la tabla precisa como detalle secundario.
- Precios: explicar ejes y rango; mostrar primero y último cierre con fechas y variación histórica calculada únicamente sobre extremos válidos de una moneda verificada. No convertir datos ausentes en cero ni calcular porcentajes con valor inicial cero o una sola fecha. Una mezcla de monedas impide dibujar una línea conjunta. El zoom no altera el resumen del rango consultado.
- El control de fecha permite avanzar y retroceder por sesiones importadas; el botón de rango completo restablece el zoom. Se puede reintentar un historial fallido conservando el rango. El redimensionado nunca debe tocar una instancia destruida durante un cambio de rango.
- Administración: los pendientes se calculan con la página cargada y se identifican como tales. No presentarlos como un diagnóstico global de las empresas ni como un error obligatorio de datos. Filtrar por reseña, indicadores incompletos, balances, referencia de precios o actualización fallida no debe modificar cuentas ni consultar fuentes nuevas.
- La comprobación de respuestas del modelo local queda pendiente hasta disponer de acceso a la red del instituto; estas funciones de lectura y gestión no dependen de ese modelo.

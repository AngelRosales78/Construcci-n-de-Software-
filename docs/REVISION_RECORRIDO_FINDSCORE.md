# Recorrido de FINDSCORE — 30 de noviembre de 2026

Revisión del uso de la web desde cero, con cuentas locales separadas Free y Pro. Se conservaron los colores, tipografías, cálculos, fuentes y permisos existentes. No se modificó Android.

| Paso | Comprobación | Resultado |
| --- | --- | --- |
| 1. Acceso y registro | Entrada con cuentas existentes, formularios y navegación entre acceso y registro | Correcto. Se corrigió el título de la pestaña al volver desde otra pantalla. No se creó otra cuenta. |
| 2. Inicio y búsqueda | Buscar Microsoft desde Inicio y abrir su resultado | Correcto. Se ajustó el singular del contador: «1 resultado», «1 empresa». |
| 3. Empresa y favoritos | Leer Altman-Z, guardar y quitar Microsoft en la cuenta Free de revisión | Correcto. El guardado confirmó el resultado y la eliminación pidió confirmación. Se restauró la selección inicial. |
| 4. Asistente Free | Enviar «Hola» y comprobar el contador | Correcto. Respondió sin consumir consultas: cinco de cinco disponibles. No se consultó al modelo del instituto. |
| 5. Planes | Revisar Free y Pro desde ambas cuentas | Precio y límites visibles: S/ 9,90 por treinta días, cinco y cincuenta consultas diarias. No se inició ni pagó una operación nueva. |
| 6. Comparador Pro | Seleccionar MSFT y AAPL, ejercicio 2024; consultar histórico | La pantalla advirtió que no había pilares comparables por sus períodos. El histórico se pudo consultar. Se mejoraron contraste, fechas, lectura accesible del control y enlaces de fuentes. |
| 7. PDF | Generar y descargar un informe individual con Free y uno comparativo de dos páginas con Pro | Correcto, sin preparar análisis de IA. La descarga confirmó la verificación del archivo. |

## Correcciones del recorrido

El PDF ahora presenta primero qué incluir y una acción clara para generarlo. La explicación es opcional y solo se prepara mediante un botón explícito. Cambiar estilo, cerrar y reabrir el panel o desmarcar la opción no inicia una nueva petición de explicación automáticamente. Desmarcarla permite generar el informe aunque no haya análisis preparado.

El archivo listo muestra la selección usada para generarlo, número de páginas, tamaño y una acción principal de descarga. El tiempo de generación y la recuperación de caché siguen disponibles en el detalle del archivo. Las casillas mantienen su texto alineado a 360 px y el botón principal conserva el verde de FINDSCORE.

El histórico comparativo conserva sus series y URLs originales. Muestra fechas legibles, decimales en español y enlaces cortos a las fuentes, en lugar de párrafos con direcciones extensas. Se cambió el contraste del gráfico para el fondo claro y se añadió un texto accesible con fecha y rendimientos al control del histórico.

## Evidencia y límites

Las capturas y el informe visual están en `../output/journey-review/recorrido.html`, fuera de Git. Son capturas de este recorrido, con observaciones que distinguen las pantallas iniciales de los ajustes posteriores. Se comprobó la ausencia de desbordamiento horizontal a 360 y 1440 px en el comparador y a su ancho habitual en registro.

Se añadieron comprobaciones de interfaz para el PDF sin IA, la salida de una explicación no preparada, cambios de estilo sin petición automática, reapertura del panel, selección del informe descargable, títulos de acceso y consulta accesible del histórico. Resultado final: 199 pruebas correctas y compilación de producción correcta. La verificación automatizada no implica conformidad completa de accesibilidad.

No se comprobó una respuesta nueva de Qwen desde casa, no se enviaron correos y no se probaron cobros reales. La pantalla mostró el estado de operaciones de prueba ya existentes. La incompatibilidad de dos períodos no se resolvió inventando notas o cambiando reglas financieras.

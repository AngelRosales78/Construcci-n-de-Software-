# FINDSCORE: exposición de quince minutos

Diego Magallanes presenta la web y Angel Rosales la parte móvil. Propuesta de reparto: Diego inicia el contexto y Angel lo continúa a mitad del bloque. En la demostración, Diego opera la web y Angel reserva su minuto para Android. Ajusten ese reparto según quién domine cada función.

## Tema y arquitectura frente a la referencia del profesor

**Tema propuesto: Educación.** En concreto, educación financiera con inteligencia artificial para comprender empresas. Es uno de los temas enumerados en la diapositiva 2 de la [presentación del profesor](https://docs.google.com/presentation/d/1S8VRr9wRNqx1zs06N6DPfVIqCPsBaghj/edit). La aprobación de esa clasificación corresponde al profesor.

**Arquitectura implementada:** web React organizada con MVVM, cliente Android Kotlin y API REST Django que accede a PostgreSQL, con servicios auxiliares y proveedores externos.

**Diferencia que deben aclarar:** la diapositiva 4 del profesor dibuja Django para Administración y Spring Boot para los usuarios web y móvil, compartiendo base de datos. El checkout revisado no contiene ese backend Spring Boot. No afirmen que ya cumplen exactamente ese diagrama. Si el profesor lo exige, es una diferencia técnica pendiente; si el esquema es referencial, expliquen el diseño que sí implementaron. No cambien de arquitectura durante la exposición ni dibujen módulos inexistentes.

## Minutos 0 a 5: contexto y presentación comercial

El texto siguiente es un guion para ensayar, no para leer mirando la pantalla. Usen como máximo seis diapositivas propias: problema, solución, experiencia, arquitectura real, Free/Pro y cierre. La presentación del profesor es una referencia de requisitos, no una presentación comercial de FINDSCORE.

### 0:00–0:40 · Apertura · Diego

«Si les muestro una empresa y les digo que su Altman-Z es nueve, probablemente muchos todavía no sabrían qué significa ese resultado. Tener un número delante no siempre ayuda a entender una empresa.

Somos Diego Magallanes y Angel Rosales. Creamos FINDSCORE para acercar la información financiera a personas que quieren aprender: reunir las cifras, explicar qué significan y permitir que el usuario pregunte sobre lo que está viendo».

### 0:40–1:25 · Necesidad y público · Diego

«Nuestro usuario puede conocer marcas como Microsoft, Apple o Meta, pero no necesariamente sabe leer un balance. Al investigar encuentra precios, porcentajes y términos que necesita interpretar por separado.

El problema que buscamos resolver es esa distancia entre encontrar información y poder explicarla. Por eso ubicamos el proyecto en educación financiera. Queremos que una persona pueda reconocer qué mide un indicador, a qué fecha corresponde y qué información todavía necesita antes de sacar conclusiones».

### 1:25–2:15 · Solución y experiencia · Diego

«En FINDSCORE el recorrido empieza con una empresa conocida. El usuario busca su nombre, abre la ficha y encuentra una lectura visual de su balance. Las zonas del puntaje ayudan a ubicarse y las tarjetas de liquidez, deudas y rentabilidad muestran cifras con sus propias fechas.

Cuando aparece una duda, puede abrir el asistente desde esa misma pantalla. Así pregunta sobre el contexto que ya tiene delante. También puede guardar empresas, consultar sus precios históricos y descargar un informe que conserva las cifras, las fechas y las fuentes».

### 2:15–3:00 · Cómo funciona y arquitectura · Angel

«La solución cuenta con una interfaz web y un cliente móvil, conectados mediante una API. En la web utilizamos React. Django valida las solicitudes, aplica las reglas y accede a PostgreSQL. Los cálculos financieros se realizan en el servidor, mientras la inteligencia artificial ayuda a explicar sus resultados.

Esta separación permite mantener las reglas de cálculo y de acceso fuera de las pantallas. También contamos con una vista administrativa para gestionar cuentas, revisar el catálogo y controlar el uso de la inteligencia artificial».

### 3:00–3:50 · Modelo de negocio · Angel

«Proponemos un modelo Free y Pro. Free permite explorar fichas, gráficos, favoritos e informes individuales, con cinco consultas de inteligencia artificial al día.

Pro cuesta nueve soles con noventa por treinta días. Amplía el cupo a cincuenta consultas diarias e incorpora el comparador y los informes comparativos. El valor está en poder estudiar las empresas dentro de un mismo recorrido, con explicaciones vinculadas a las cifras disponibles.

La renovación es manual. Hemos integrado Mercado Pago en su entorno de pruebas para demostrar el flujo, sin realizar cobros reales».

### 3:50–4:30 · Confianza y límites · Angel

«Para nosotros también es importante mostrar los límites de la información. Un dato ausente no se reemplaza por cero. Cada indicador conserva su referencia y, si dos períodos no permiten comparar sus notas, la aplicación lo comunica.

Los precios son históricos importados y las simulaciones son escenarios calculados. La plataforma ayuda a interpretar información y desarrollar criterio financiero. No promete ganancias ni presenta una clasificación académica como una garantía sobre una empresa».

### 4:30–5:00 · Cierre y transición · Diego

«Nuestra propuesta es convertir una ficha llena de números en un punto de partida para aprender. El usuario puede observar una cifra, entender qué mide, formular una pregunta y conservar su lectura en un informe.

Ahora les mostraremos ese recorrido con empresas y datos que ya están cargados en la aplicación, empezando por la búsqueda y terminando con la descarga de un reporte».

## Minutos 5 a 10: demostración de cinco minutos

Dejen las sesiones y pantallas preparadas antes de comenzar. No consuman el tiempo del recorrido escribiendo contraseñas, buscando credenciales o haciendo un pago. Si el jurado pide registro o pago, muéstrenlo durante las preguntas con las condiciones de prueba explicadas.

| Tiempo total | Responsable | Acción concreta | Frase breve |
| --- | --- | --- | --- |
| 5:00–5:25 | Diego | Desde Inicio, buscar Microsoft y abrir la ficha | «Partimos de una empresa que el usuario conoce». |
| 5:25–6:10 | Diego | Señalar la zona Altman-Z, la fecha y una tarjeta de liquidez o deudas | «El puntaje no es una nota sobre diez. Esta es su zona y este es el cierre utilizado. Cada tarjeta conserva su propia fecha». |
| 6:10–6:55 | Diego | Abrir el asistente y hacer una sola pregunta: «¿Cómo están sus deudas?» | «La explicación usa el contexto de esta empresa. Aquí puedo revisar las referencias o pedir que lo explique de forma más sencilla». |
| 6:55–7:30 | Diego | Mostrar Mi suscripción y las dos tarjetas Free/Pro | «Cinco consultas diarias en Free y cincuenta en Pro, por S/ 9,90 durante treinta días». |
| 7:30–8:45 | Angel | Mostrar en Android un recorrido que él haya validado: acceso, búsqueda y ficha, o una acción equivalente disponible | «La experiencia móvil consulta la API del proyecto». Angel debe confirmar antes qué acciones puede demostrar sin fallos. Este bloque no fue validado en el dispositivo durante la revisión de la web. |
| 8:45–9:30 | Diego | En una pestaña preparada con Pro: comparar GOOGL y META, año 2024; abrir el PDF sin añadir explicación y descargarlo | «En esta selección hay cuatro pilares comparables. El quinto conserva su aviso de datos faltantes. El informe mantiene la selección que mostramos». |
| 9:30–10:00 | Diego | Abrir Administración y señalar usuarios, catálogo y límites de IA, sin modificar nada | «El administrador encuentra desde aquí las cuentas, los datos y las reglas de uso». |

### Ejemplo del comparador verificado

Se consultó la API local para `a=GOOGL`, `b=META`, `fiscal_year=2024`. Ambos períodos fueron del 1 de enero al 31 de diciembre de 2024 y hubo cuatro pilares comparables. La respuesta fue `partial`, no una comparación completa de cinco pilares. No anuncien cinco ni un ganador global.

La selección Microsoft/Apple de 2024 sirve para mostrar un caso de incompatibilidad de períodos. Para el recorrido comercial principal, GOOGL/META ofrece una demostración más útil sin cambiar datos ni reglas.

### Qué hacer si la IA no responde a tiempo

Comprueben la conexión del instituto y el cupo de la cuenta antes de presentar. La cuenta de revisión Pro usada en pruebas llegó a consumir su cupo; no elijan una cuenta solo porque su nombre diga «Pro» o «Free». El plan y el contador reales de la pantalla son la referencia.

Si la conexión falla, expliquen que el chat depende de ese servicio y muestren Lectura rápida o una captura real de una prueba anterior, claramente identificada como anterior. No finjan que una captura o una lectura calculada es una respuesta nueva del modelo. Para evitar sobrepasar el bloque, no encadenen varias preguntas ni insistan con reintentos.

## Minutos 10 a 15: preguntas del jurado

El jurado decide las preguntas. Prepárense para responder en unos veinte o treinta segundos y, si pide evidencia, abrir una función concreta durante otros veinte segundos. No recorran todas las carpetas mientras hablan.

| Pregunta probable | Respuesta que puedes dar | Dónde demostrarlo |
| --- | --- | --- |
| ¿Por qué alguien pagaría si puede usar Google u otra IA? | «Reunimos la ficha, las reglas de cálculo, las fechas y una conversación ligada a esos datos. Pro amplía las consultas y facilita comparar e informar dentro del mismo recorrido. El valor que proponemos es ese trabajo organizado». | Ficha, asistente y tarjetas Free/Pro. No prometas exclusividad de datos públicos. |
| ¿Qué arquitectura implementaron? | «Cliente-servidor con API REST. MVVM en React, Django para validaciones y negocio y PostgreSQL para persistencia». | Seguir el recorrido de archivos del apartado 1 de la guía técnica. |
| ¿Y Spring Boot, que aparece en el esquema del profesor? | «Ese esquema muestra una separación de backends que no está implementada en este checkout. Nuestra versión actual utiliza Django. Debemos distinguir el diseño solicitado del que efectivamente entregamos». | Arquitectura real y diagrama del profesor. Si es obligatorio, reconocer la diferencia pendiente. |
| ¿La IA calcula el puntaje? | «El servidor calcula. El modelo explica evidencias seleccionadas y su texto se valida antes de mostrarlo». | `backend/api/views.py`, `assistant_prompts.py` y `assistant_chat.py`. La guía técnica enlaza las líneas. |
| ¿Por qué faltan datos o no se puede comparar? | «Exigimos componentes y períodos compatibles. No inventamos un cero ni un promedio parcial para completar la pantalla». | `pillars.py` y `comparison_views.py`, con el aviso visible de la selección. |
| ¿Cómo evitan abusos del plan Free? | «La API reserva el cupo por cuenta y día de Lima dentro de una transacción. El límite no depende del contador que muestra el navegador». | `ai_allowance.py`, método `reserve`. |
| ¿Cómo saben que alguien pagó? | «El servidor consulta la orden al proveedor y verifica su importe, referencia, moneda y acreditación antes de activar Pro». | `payments.py`, funciones `verify_remote` y `reconcile`. Aclarar que la integración actual es de prueba. |
| ¿Qué hicieron ustedes y en qué les ayudó la IA? | «Usamos Codex como apoyo para implementar, revisar, depurar, preparar pruebas y documentación. Nuestra responsabilidad es comprender y validar lo que entregamos. Qwen es la IA integrada que utiliza el usuario final». | Una función que puedas explicar y sus pruebas, sin atribuirte trabajo manual que recibió asistencia. |
| ¿Están listos para producción? | «Es una versión funcional de presentación, con límites y pruebas identificados. Publicarla implica preparar infraestructura, secretos, HTTPS, operación y comprobar las integraciones reales». | Iniciador local, configuración y límites de la guía técnica. |

## Archivos que conviene dejar abiertos en Visual Studio Code

La [guía técnica](./DEFENSA_TECNICA_FINDSCORE.md) contiene los enlaces absolutos a cada archivo y las líneas revisadas. Para no perder tiempo, deja estos grupos abiertos:

1. `CompanyDashboard.jsx`, `useCompanyDashboardViewModel.js`, `companyRepository.js` y `api.js`: recorrido de una ficha.
2. `backend/api/views.py`, cerca de `calculate_altman_z`: fórmula y validaciones.
3. `assistant_connection.py`, `assistant_prompts.py`, `assistant_chat.py` y `ai_allowance.py`: IA y cupos.
4. `payments.py` y `report_views.py`: acreditación, idempotencia, propiedad de los reportes y cola.

Durante los primeros diez minutos céntrense en la experiencia y el valor del producto. Abran el código cuando el jurado lo pida. Mantengan cerradas las credenciales, tokens y configuraciones privadas.

## Ensayo previo

- Cronometrar por separado cinco minutos de contexto y cinco de demostración. Si se alarga, quitar explicaciones repetidas antes que acelerar la voz.
- Angel valida su recorrido Android y confirma que su cliente usa el backend y la dirección correctos. En esta tarea no se modificó Kotlin.
- Diego verifica conexión y cupo de IA, plan real de cada cuenta, selección GOOGL/META 2024, worker PDF y acceso de administrador.
- Confirmar con el profesor si Spring Boot es obligatorio y si acepta Educación como tema del proyecto. No se puede deducir una aprobación solo a partir de la presentación.

# Ajustes de pantallas pequeñas

Se revisaron acceso, perfil y Administración a 360 px. Los formularios de acceso y perfil conservaron sus campos y reglas; no se cambiaron contraseñas, cuentas ni permisos.

En Administración se compactaron los filtros, con búsqueda a todo el ancho y campos relacionados en dos columnas. Las opciones generales se acortaron dentro de controles que ya tienen etiqueta. Los filtros de usuarios ocuparon 241 px en la comprobación final. Los del catálogo ocuparon aproximadamente 263 px, con la cobertura de datos a todo el ancho.

Las tablas conservan todas sus columnas. Cuando no caben, aparece una indicación de desplazamiento y la región se puede enfocar y recorrer con las flechas del teclado. En usuarios, el nombre permanece visible mientras se desplaza la tabla hasta las acciones. El identificador se muestra debajo del nombre en esa vista; en escritorio conserva su columna original.

La prueba real con teclado desplazó la tabla de usuarios 544 px manteniendo el nombre en el borde izquierdo. No se ejecutaron cambios de rol, plan o bloqueo. A 360 px no hubo desbordamiento horizontal de la página. A 1440 px se conservó la columna ID, el nombre dejó de ser fijo y no se mostró el aviso innecesario de desplazamiento.

Las capturas locales están en `../output/small-screen-polish/`, fuera de Git. La suite de interfaz pasó 200 pruebas y la compilación de producción fue correcta. La revisión no acredita conformidad completa de accesibilidad ni todos los tamaños y dispositivos posibles.

Archivos principales: `components/shared/ScrollableTable.jsx`, `components/shared/scrollable-table.css`, `components/account/AdminUsersPage.jsx`, `components/account/AdminCompaniesPage.jsx` y `components/account/account.css`, dentro de `frontend/src/`.

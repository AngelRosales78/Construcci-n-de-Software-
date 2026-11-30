# Pagos de prueba con FINDSCORE local

La aplicacion y su servidor siguen en la laptop. No requieren hosting, tuneles,
dominio publico ni webhooks entrantes. Se necesita internet para abrir Mercado
Pago y para que el servidor consulte su API. Se mantienen los cobros de prueba.

## Recorrido

1. En Mi suscripcion, elegir Pro: PEN 9.90 por 30 dias.
2. Preparar la orden. El servidor verifica que el vendedor sea de prueba de Peru.
3. Abrir el enlace de Mercado Pago en otra pestana. Para probar, usar incognito,
   la tarjeta ficticia oficial y APRO como titular. El correo ficticio se prellena.
4. Terminar el checkout y volver a la pestana de FINDSCORE.
5. Al recuperar el foco, se consulta el pago (con un intervalo minimo de 10 s).
   El boton Verificar estado del pago permite consultar tambien manualmente.
6. Pro se activa solo cuando el servidor confirma la orden y el pago completo
   directamente con la API de Mercado Pago. Se registra un unico comprobante.

Las nuevas ordenes locales no contienen URLs publicas ni retorno automatico.
Una orden antigua puede conservar su retorno anterior; si esa direccion ya no
funciona, volver manualmente a FINDSCORE y verificar el estado.
Si un checkout anterior sin payer queda bloqueado por incompatibilidad de
usuarios, no reutilizar su sesion fatal ni borrar el historial. La funcion de
mantenimiento replace_legacy_test_order comprueba vendedor, referencia,
importe, estado created y ausencia de pagos; cancela primero la orden en
Mercado Pago, confirma la cancelacion y crea un reemplazo para el mismo usuario.
No cancela pagos acreditados, con transacciones o en proceso. Los reintentos
recuperan la misma orden nueva mediante una clave determinista.

## Configuracion privada

Usar Configure-MercadoPago-Test.ps1 -LocalCheckout. Se necesitan el Access Token
y el ID del vendedor de prueba; la firma de webhooks es opcional en modo local.
Las credenciales se guardan cifradas con Windows fuera de Git. Load-MercadoPago-Test.ps1
carga MERCADOPAGO_LOCAL_CHECKOUT=True desde el archivo privado y deja vacias
las URLs de callback. Reiniciar solo la API con Restart-Platform-Api.ps1.

En otros entornos, MERCADOPAGO_LOCAL_CHECKOUT=False conserva el flujo con
webhook firmado y retorno HTTPS. No activar un tunel para la demostracion local.

## Verificaciones de seguridad

- La consulta directa exige sesion y que la orden pertenezca al usuario.
- No se aceptan resultados, precios o monedas elegidos desde el navegador.
- Se validan vendedor de prueba, identificador ORDTST, referencia, PEN, importe
  total, total pagado y estado acreditado de todos los pagos.
- Un webhook sin firma valida nunca activa Pro, tampoco en modo local.
- Una consulta del servidor no inventa una fecha de notificacion firmada.
- Consultas repetidas y una notificacion tardia no duplican recibos ni vigencia.
- Errores de red, pagos pendientes, importes incompletos y ordenes ajenas no activan Pro.

## Evidencia

Mercado Pago confirmo la compra ficticia como processed/accredited por PEN 9.90.
El usuario de recorrido paso de Free a Pro mediante la consulta autenticada,
sin webhook: 30 dias, 50 consultas diarias, un comprobante, sin renovacion automatica.
Una segunda consulta conservo el mismo comprobante y vencimiento.
Tambien se creo una orden nueva aceptada por Mercado Pago sin config de URLs publicas.
No quedaron procesos cloudflared ni listeners del gateway en 58021.

Tambien se reparo la orden antigua que Diego estaba reabriendo. Se completo
su reemplazo en su ventana de invitado: Mercado Pago mostro el pago acreditado
y Mi suscripcion mostro Plan Pro, Activo. Las capturas quedaron en la carpeta
privada output/mercadopago-local (user-payment-approved.png y user-pro-active.png).

Pruebas: 53 de pagos en PostgreSQL temporal, 182 de frontend y build de produccion.
Las pruebas automaticas usan respuestas controladas; la compra y la consulta
contra Mercado Pago se comprobaron por separado con el vendedor de prueba.
La evidencia privada sin claves esta en output/mercadopago-local/local-verification.json.

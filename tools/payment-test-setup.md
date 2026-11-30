# Pagos de prueba desde una laptop

Estado: gateway probado y tunel temporal autorizado por Diego. Se verificaron
desde internet 404 en rutas privadas y 401 en un webhook sin firma.
La URL actual y los procesos pertenecen al entorno privado de la laptop;
no fijar la direccion temporal en el repositorio.

Antes de iniciar el tunel, confirmar con Diego que autoriza el acceso temporal
mediante Cloudflare exclusivamente a las dos rutas siguientes. El trafico de
esas rutas pasa por Cloudflare. No publicar Django ni Vite directamente.

- POST /api/v1/payments/mercadopago/webhook/
- GET /api/v1/payments/mercadopago/return/

El gateway escucha solo en 127.0.0.1:58021. Rechaza otras rutas y no reenvia
cookies, tokens de sesion, Authorization ni cabeceras de proxy. El webhook
mantiene la firma y la comprobacion de la orden en el backend. El retorno
redirige unicamente a la web local y no activa Pro. No hay registros de consultas.

Descargar cloudflared de la distribucion oficial de Cloudflare fuera de Git.
Tras la autorizacion, ejecutar Start-Payment-Test-Tunnel.ps1 con la ruta del
ejecutable. La direccion trycloudflare cambia al reiniciar; actualizar tambien
la configuracion privada y Mercado Pago. El acceso termina al parar el tunel.

En FINDSCORE de Mercado Pago Developers, entorno Prueba, Webhooks: ingresar
la URL HTTPS resultante mas /api/v1/payments/mercadopago/webhook/ y seleccionar
Order (Mercado Pago), coherente con la API de Orders. No activar Produccion.
Guardar puede generar la firma secreta; confirmar ese paso con el usuario
si corresponde a la creacion de una credencial persistente.

Se guardaron webhook y evento Order en Prueba con la confirmacion de Diego.
Access Token y firma se guardaron cifrados con Windows fuera de Git. Se verifico
el vendedor de Peru con la etiqueta test_user y se reinicio solo la API.
La API local anuncio ready=true y creo una orden ORDTST por PEN 9.90.
Se creo una cuenta Free local separada, sin correo personal ni cambios en
las cuentas existentes. Se completo el checkout con Mastercard ficticia 0604,
titular APRO y test_payer_123456789@testuser.com. Mercado Pago devolvio
processed/accredited y total_paid_amount=9.90. Falta recibir el webhook firmado,
activar Pro y verificar el comprobante: el tunel expiro y la red no permite
restablecer la conexion con Cloudflare por el puerto 7844 (TCP ni UDP).
No marcar esta prueba de extremo a extremo como completa hasta verificar Pro.
El estado local quedo review y Free: no se fabrico una notificacion ni se
activo Pro manualmente. Se detuvieron los reintentos fallidos de Cloudflare.
localhost.run se propuso como alternativa, pero su puerto SSH tampoco
respondio en la comprobacion; no se abrio un tunel con ese proveedor.
Para terminar se necesita un callback publico accesible (por ejemplo un
backend desplegado o un proveedor de tunel accesible desde esta red). Cambiar
el proveedor que transporta notificaciones requiere la autorizacion de Diego.

Las nuevas ordenes incluyen el correo ficticio que funciono; ya no es necesario
inventar uno durante el checkout. El configurador no pide crear una cuenta
compradora. Un correo personalizado debe respetar test_payer_[0-9]{1,10}@testuser.com.
Los correos reales y los ejemplos no compatibles se rechazan.
Antes de crear una orden, el servidor comprueba el retorno HTTPS y su destino
local fijo, sin seguirlo ni enviar credenciales. Si el tunel cayo, rechaza la
creacion con un mensaje claro. Una orden created permanece Listo para pagar.

Validacion: 36 pruebas de pagos pasaron con PostgreSQL y caches temporales
separados de la aplicacion; 5 pruebas del gateway pasaron sin trafico externo.
Las pruebas automatizadas no crean pagos externos. La comprobacion manual
posterior si creo una orden de prueba y confirmo el pago ficticio en Mercado Pago.

Payment-SecretBridge.ps1 permite transferir las dos claves desde una lectura UI
autorizada cifrandolas con RSA-OAEP-SHA256 antes de escribir archivos. La clave
privada se protege con Windows; la configuracion final usa SecureString y
Export-Clixml. No imprimir claves ni guardarlas en el repositorio. Cuando el
contexto de ejecucion y el usuario de Windows difieren, usar el puente -host
para que la configuracion pueda cargarse al reiniciar desde Windows.

Pruebas locales: python -B tools/test_payment_callback_gateway.py
Cubren aislamiento de rutas, limites, retorno fijo, cabeceras y errores del servidor.
No crean ordenes ni contactan Mercado Pago.

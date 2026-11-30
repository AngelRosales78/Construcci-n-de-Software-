param([string]$SellerId,[string]$PublicBase,[Security.SecureString]$AccessToken,[Security.SecureString]$WebhookSecret,[switch]$LocalCheckout)
$ErrorActionPreference='Stop'
$mpRepo=Split-Path $PSScriptRoot -Parent
$mpProject=Split-Path $mpRepo -Parent
$mpRuntime=Join-Path $mpProject 'presentation_runtime_sprint3'
$mpPython=Join-Path $mpProject 'validation_env/Scripts/python.exe'
Write-Host 'Conectar Mercado Pago SOLO en modo de prueba. No se crean pagos durante esta configuración.'
$mpSellerId=$SellerId
if (!$mpSellerId) {$mpSellerId=Read-Host 'ID del vendedor de prueba'}
$mpBuyerEmail='test_payer_123456789@testuser.com'
$mpPublicBase=$PublicBase
if (!$mpPublicBase -and !$LocalCheckout) {$mpPublicBase=Read-Host 'Dirección HTTPS pública de las notificaciones (sin ruta)'}
$mpPublicBase=if ($LocalCheckout) {''} else {$mpPublicBase.TrimEnd('/')}
$mpAccess=$AccessToken
if (!$mpAccess) {$mpAccess=Read-Host 'Access Token de la aplicación del vendedor de prueba' -AsSecureString}
$mpSecret=$WebhookSecret
if (!$mpSecret -and !$LocalCheckout) {$mpSecret=Read-Host 'Clave secreta de Webhooks' -AsSecureString}
if (!$mpSecret) {$mpSecret=[Security.SecureString]::new()}
if ($mpSellerId -notmatch '^[0-9]{1,40}$') {throw 'Revisa el identificador del vendedor de prueba.'}
if (!$LocalCheckout) {
    $mpAddress=[Uri]$mpPublicBase
    if ($mpAddress.Scheme -ne 'https' -or $mpAddress.AbsolutePath -ne '/' -or $mpAddress.Query -or $mpAddress.Fragment) {throw 'Se requiere el origen HTTPS, sin rutas ni parámetros.'}
}
$mpPrevious=@{}
$mpValues=@{
    PAYMENT_PROVIDER='mercadopago_test'; MERCADOPAGO_TEST_SELLER_ID=$mpSellerId; MERCADOPAGO_TEST_BUYER_EMAIL=$mpBuyerEmail;
    MERCADOPAGO_LOCAL_CHECKOUT=[string][bool]$LocalCheckout;
    MERCADOPAGO_RETURN_URL=$(if($LocalCheckout){''}else{$mpPublicBase+'/api/v1/payments/mercadopago/return/'});
    MERCADOPAGO_WEBHOOK_URL=$(if($LocalCheckout){''}else{$mpPublicBase+'/api/v1/payments/mercadopago/webhook/'});
    MERCADOPAGO_ACCESS_TOKEN=[Net.NetworkCredential]::new('', $mpAccess).Password;
    MERCADOPAGO_WEBHOOK_SECRET=[Net.NetworkCredential]::new('', $mpSecret).Password
}
try {
    foreach($mpName in $mpValues.Keys) {
        $mpPrevious[$mpName]=[Environment]::GetEnvironmentVariable($mpName,'Process')
        [Environment]::SetEnvironmentVariable($mpName,$mpValues[$mpName],'Process')
    }
    Push-Location (Join-Path $mpRepo 'backend')
    try {
        & $mpPython -B manage.py check_mercadopago_test --verify-seller
        if ($LASTEXITCODE -ne 0) {throw 'No se guardó la configuración: la verificación del vendedor falló.'}
    } finally {Pop-Location}
    New-Item -ItemType Directory -Force -Path $mpRuntime | Out-Null
    [PSCustomObject]@{SellerId=$mpSellerId;BuyerEmail=$mpBuyerEmail;PublicBase=$mpPublicBase;AccessToken=$mpAccess;WebhookSecret=$mpSecret;LocalCheckout=[bool]$LocalCheckout} |
        Export-Clixml -LiteralPath (Join-Path $mpRuntime 'mercadopago-test.xml')
    Write-Host 'Configuración cifrada guardada para tu usuario de Windows. Reinicia el servidor de la plataforma para cargarla.'
    if($LocalCheckout){Write-Host 'Modo local: no se necesita tunel ni direccion publica. El servidor verifica directamente el pago.'}
    else {Write-Host ('Configura la URL de notificaciones en Mercado Pago: '+$mpPublicBase+'/api/v1/payments/mercadopago/webhook/')}
} finally {
    foreach($mpName in $mpPrevious.Keys) {[Environment]::SetEnvironmentVariable($mpName,$mpPrevious[$mpName],'Process')}
    $mpValues=$null; $mpAccess=$null; $mpSecret=$null
}

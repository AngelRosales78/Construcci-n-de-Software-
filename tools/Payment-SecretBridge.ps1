# One-way, encrypted transfer from an authorized UI read to local configuration.
# No credential is printed or stored as plaintext on disk.
param([switch]$Initialize,[ValidatePattern('^payment-bridge(?:-host)?$')][string]$KeyName='payment-bridge')
$ErrorActionPreference='Stop'
$bridgeRepo=Split-Path $PSScriptRoot -Parent
$bridgeRuntime=Join-Path (Split-Path $bridgeRepo -Parent) 'presentation_runtime_sprint3'
$bridgeRsa=[System.Security.Cryptography.RSA]::Create(4096)
try {
    if ($Initialize) {
        if (Test-Path (Join-Path $bridgeRuntime ($KeyName+'-private.xml'))) {throw 'Ya existe un puente privado. No se reemplaza automaticamente.'}
        $bridgePrivate=[Convert]::ToBase64String($bridgeRsa.ExportPkcs8PrivateKey()) | ConvertTo-SecureString -AsPlainText -Force
        $bridgePrivate | Export-Clixml -LiteralPath (Join-Path $bridgeRuntime ($KeyName+'-private.xml'))
        $bridgeRsa.ExportSubjectPublicKeyInfoPem() | Set-Content -LiteralPath (Join-Path $bridgeRuntime ($KeyName+'-public.pem')) -Encoding ascii
        Write-Host 'Puente de credenciales preparado. Clave privada protegida por Windows.'
    } else {
        $bridgePrivate=Import-Clixml -LiteralPath (Join-Path $bridgeRuntime ($KeyName+'-private.xml'))
        $bridgeBytes=[Convert]::FromBase64String([Net.NetworkCredential]::new('', $bridgePrivate).Password)
        $bridgeRead=0
        $bridgeRsa.ImportPkcs8PrivateKey($bridgeBytes,[ref]$bridgeRead)
        $bridgeEnvelope=Get-Content -LiteralPath (Join-Path $bridgeRuntime ($KeyName+'-envelope.json')) -Raw | ConvertFrom-Json
        $bridgeResult=@{}
        foreach($bridgeField in @('access_token','webhook_secret')) {
            $bridgeClear=$bridgeRsa.Decrypt([Convert]::FromBase64String($bridgeEnvelope.$bridgeField),[System.Security.Cryptography.RSAEncryptionPadding]::OaepSHA256)
            $bridgeResult[$bridgeField]=[System.Text.Encoding]::UTF8.GetString($bridgeClear) | ConvertTo-SecureString -AsPlainText -Force
            [Array]::Clear($bridgeClear,0,$bridgeClear.Length)
        }
        $bridgeState=Get-Content -LiteralPath (Join-Path $bridgeRuntime 'payment-tunnel.json') -Raw | ConvertFrom-Json
        & (Join-Path $PSScriptRoot 'Configure-MercadoPago-Test.ps1') -SellerId $bridgeEnvelope.seller_id -PublicBase $bridgeState.public_base -AccessToken $bridgeResult.access_token -WebhookSecret $bridgeResult.webhook_secret
    }
} finally {
    if ($bridgeBytes) {[Array]::Clear($bridgeBytes,0,$bridgeBytes.Length)}
    $bridgePrivate=$null; $bridgeResult=$null; $bridgeRsa.Dispose()
}

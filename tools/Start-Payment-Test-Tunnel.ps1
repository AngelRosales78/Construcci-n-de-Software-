# Run only after the user approves temporary public access to the callback gateway.
param([Parameter(Mandatory=$true)][string]$CloudflaredPath)
$ErrorActionPreference='Stop'
$paymentRepo=Split-Path $PSScriptRoot -Parent
$paymentProject=Split-Path $paymentRepo -Parent
$paymentPython=Join-Path $paymentProject 'validation_env/Scripts/python.exe'
# The venv launcher can spawn a different PID. This stdlib-only gateway uses
# the base interpreter so the listener and the process we stop are identical.
$paymentPython=(& $paymentPython -c 'import sys; print(sys._base_executable)').Trim()
if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $paymentPython)) {throw 'No se encontro Python para el gateway.'}
$paymentGateway=Join-Path $PSScriptRoot 'payment_callback_gateway.py'
$paymentRuntime=Join-Path $paymentProject 'presentation_runtime_sprint3'
if (!(Test-Path -LiteralPath $CloudflaredPath -PathType Leaf)) {throw 'Falta el ejecutable oficial de cloudflared.'}
if (Get-NetTCPConnection -LocalPort 58021 -State Listen -ErrorAction SilentlyContinue) {throw 'El puerto del gateway ya esta ocupado. No se publicara un proceso desconocido.'}
New-Item -ItemType Directory -Force -Path $paymentRuntime | Out-Null
$paymentProxy=Start-Process -FilePath $paymentPython -ArgumentList @('-B',('"'+$paymentGateway+'"')) -WindowStyle Hidden -PassThru `
    -RedirectStandardOutput (Join-Path $paymentRuntime 'payment-gateway.out.log') `
    -RedirectStandardError (Join-Path $paymentRuntime 'payment-gateway.err.log')
try {
    $paymentStarted=$false
    for($paymentAttempt=0;$paymentAttempt -lt 30;$paymentAttempt++) {
        if ($paymentProxy.HasExited) {throw 'El gateway no pudo iniciarse.'}
        $paymentListener=Get-NetTCPConnection -LocalPort 58021 -State Listen -ErrorAction SilentlyContinue
        if ($paymentListener -and $paymentListener.OwningProcess -eq $paymentProxy.Id) {$paymentStarted=$true;break}
        Start-Sleep -Milliseconds 100
    }
    if (!$paymentStarted) {throw 'No se pudo verificar el gateway local.'}
    Write-Host 'Solo se publican webhook y retorno de pagos. La web y administracion siguen locales.'
    Write-Host 'La URL HTTPS aparecera abajo. Ctrl+C cierra el acceso temporal.'
    & $CloudflaredPath tunnel --no-autoupdate --url http://127.0.0.1:58021
} finally {
    if (!$paymentProxy.HasExited) {$paymentProxy.Kill();$paymentProxy.WaitForExit()}
}

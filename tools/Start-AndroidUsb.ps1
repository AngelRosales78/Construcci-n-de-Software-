param(
    [string]$Serial,
    [string]$ServerProject,
    [ValidateRange(1, 65535)][int]$Port = 8000,
    [string]$Adb,
    [switch]$ServerOnly,
    [string]$Python
)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
if (!$ServerProject) { $ServerProject = $projectRoot }
if ($ServerOnly -and $Serial) { throw '-Serial requiere un teléfono conectado y no se usa con -ServerOnly.' }
if (!$ServerOnly) {
    if (!$Adb) {
        $localProperties = Join-Path $projectRoot 'android/local.properties'
        $sdkEntry = if (Test-Path -LiteralPath $localProperties) {
            Get-Content -LiteralPath $localProperties | Where-Object { $_ -match '^sdk\.dir\s*=' } | Select-Object -First 1
        }
        $sdk = if ($sdkEntry) { ($sdkEntry -replace '^sdk\.dir\s*=\s*', '').Replace('\:', ':').Replace('\\', '\') }
            elseif ($env:ANDROID_HOME) { $env:ANDROID_HOME }
            else { Join-Path $env:LOCALAPPDATA 'Android/Sdk' }
        $Adb = Join-Path $sdk 'platform-tools/adb.exe'
    }
    if (!(Test-Path -LiteralPath $Adb)) { throw 'No se encontró adb. Indica la ruta con -Adb o instala Platform Tools desde Android Studio.' }
    $rawDevices = & $Adb devices
    if ($LASTEXITCODE -ne 0) { throw 'No se pudo comunicar con Android. Revisa Platform Tools y vuelve a intentarlo.' }
    $devices = @($rawDevices | ForEach-Object {
        if ($_ -match '^(\S+)\s+(device|unauthorized|offline)\s*$' -and $Matches[1] -notmatch '^emulator-') {
            [pscustomobject]@{ Serial = $Matches[1]; State = $Matches[2] }
        }
    })
    if ($Serial) { $devices = @($devices | Where-Object Serial -eq $Serial) }
    if ($devices.Count -eq 0) {
        throw 'Conecta el teléfono con un cable de datos, activa Depuración USB en sus Opciones de desarrollador y acepta la autorización en el teléfono. Después repite este comando.'
    }
    if ($devices.Count -ne 1) { throw 'Hay varios dispositivos. Selecciona uno con -Serial (identificador mostrado por adb devices).' }
    $device = $devices[0]
    if ($device.State -eq 'unauthorized') { throw 'Desbloquea el teléfono y acepta la autorización de depuración USB; después repite el comando.' }
    if ($device.State -ne 'device') { throw 'El teléfono está offline. Desconecta y conecta el cable y espera a que Android termine de iniciar.' }
}

# Reuse the already downloaded local model without copying several GB or any secrets.
$aiRoot = Join-Path $ServerProject '.local-ai'
if (!(Test-Path -LiteralPath (Join-Path $aiRoot 'bin/ollama.exe'))) {
    $aiRoot = Join-Path (Split-Path -Parent $projectRoot) 'Script 2/.local-ai'
}
$ollama = Join-Path $aiRoot 'bin/ollama.exe'
try { $null = Invoke-RestMethod -Uri 'http://127.0.0.1:11434/api/tags' -TimeoutSec 2; $aiRunning = $true }
catch { $aiRunning = $false }
if (!$aiRunning -and (Test-Path -LiteralPath $ollama)) {
    $oldModelPath = $env:OLLAMA_MODELS; $oldHost = $env:OLLAMA_HOST; $oldCloud = $env:OLLAMA_NO_CLOUD
    try {
        $env:OLLAMA_MODELS = Join-Path $aiRoot 'models'; $env:OLLAMA_HOST = '127.0.0.1:11434'; $env:OLLAMA_NO_CLOUD = '1'
        Start-Process -FilePath $ollama -ArgumentList 'serve' -WindowStyle Hidden -RedirectStandardOutput (Join-Path $projectRoot 'ollama.stdout.log') -RedirectStandardError (Join-Path $projectRoot 'ollama.stderr.log') | Out-Null
    } finally { $env:OLLAMA_MODELS = $oldModelPath; $env:OLLAMA_HOST = $oldHost; $env:OLLAMA_NO_CLOUD = $oldCloud }
}

# PostgreSQL y Redis del servidor compartido (docker-compose.yml).
if (!(Get-Command docker -ErrorAction SilentlyContinue)) { throw 'Falta Docker Desktop: el servidor usa PostgreSQL y Redis en contenedores.' }
# docker escribe avisos en stderr; en PowerShell 5.1 no deben detener el script.
# Reutiliza sp500_postgres y sp500_redis si ya existen (aunque se crearan desde otra carpeta).
$previousPreference = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
$composeExit = 0
foreach ($service in 'postgres', 'redis') {
    $name = "sp500_$service"
    $exists = & docker ps -a --filter "name=^/$name$" --format '{{.Names}}' 2>$null
    if ($exists -eq $name) { & docker start $name 2>&1 | Out-Null }
    else { & docker compose -f (Join-Path $ServerProject 'docker-compose.yml') up -d $service 2>&1 | Out-Null }
    if ($LASTEXITCODE -ne 0) { $composeExit = $LASTEXITCODE }
}
$ErrorActionPreference = $previousPreference
if ($composeExit -ne 0) { throw 'No se pudo iniciar PostgreSQL/Redis. Abre Docker Desktop, espera a que su motor esté iniciado y repite este comando.' }
$dbReady = $false
for ($attempt = 0; $attempt -lt 30; $attempt++) {
    $ErrorActionPreference = 'Continue'; & docker exec sp500_postgres pg_isready -U sp500_user -d sp500_platform *> $null; $ErrorActionPreference = $previousPreference
    if ($LASTEXITCODE -eq 0) { $dbReady = $true; break }
    Start-Sleep -Seconds 2
}
if (!$dbReady) { throw 'PostgreSQL no respondió. Revisa el contenedor sp500_postgres en Docker Desktop.' }

function Test-RegistrationApi {
    # A running API rejects an empty registration form with HTTP 400 and creates no account.
    try {
        Invoke-WebRequest -Uri "http://127.0.0.1:$Port/api/v1/auth/register/" -Method Post -ContentType 'application/json' -Body '{}' -TimeoutSec 3 -UseBasicParsing | Out-Null
        return $false
    } catch {
        $reply = $_.Exception.Response
        if (!$reply -or [int]$reply.StatusCode -ne 400) { return $false }
        return [bool]($_.ErrorDetails.Message -match 'username|password')
    }
}

if (!(Test-RegistrationApi)) {
    $python = @($Python, (Join-Path $ServerProject '.venv/Scripts/python.exe'), (Join-Path (Split-Path -Parent $projectRoot) 'Script 2/.venv/Scripts/python.exe')) |
        Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -First 1
    $runner = Join-Path $ServerProject 'tools/run_android_backend.py'
    if (!$python -or !(Test-Path -LiteralPath $runner)) { throw 'No se encontró Python o tools/run_android_backend.py.' }
    $stdout = Join-Path $projectRoot 'android-usb-server.stdout.log'
    $stderr = Join-Path $projectRoot 'android-usb-server.stderr.log'
    $server = Start-Process -FilePath $python -ArgumentList @(('"' + $runner + '"'), '--port', "$Port") -WorkingDirectory $ServerProject -WindowStyle Hidden -RedirectStandardOutput $stdout -RedirectStandardError $stderr -PassThru
    Write-Host "Iniciando el servidor compartido (proceso $($server.Id))..."
    $ready = $false
    for ($attempt = 0; $attempt -lt 60; $attempt++) {
        if (Test-RegistrationApi) { $ready = $true; break }
        if ($server.HasExited) { break }
        Start-Sleep -Seconds 1
    }
    if (!$ready) { throw "La API no está disponible. Si es la primera vez, ejecuta tools/Prepare-AndroidServer.ps1. Revisa $stderr." }
}
if ($ServerOnly) {
    Write-Host "API disponible en http://127.0.0.1:$Port/api/v1/."
    return
}
& $Adb -s $device.Serial reverse "tcp:$Port" "tcp:$Port"
if ($LASTEXITCODE -ne 0) { throw 'No se pudo abrir la conexión USB hacia el servidor.' }
$forwarding = & $Adb -s $device.Serial reverse --list
if ($LASTEXITCODE -ne 0 -or !($forwarding -match "tcp:$Port\s+tcp:$Port")) {
    throw 'Android no confirmó el túnel USB. Desconecta y vuelve a conectar el teléfono.'
}
& (Join-Path $PSScriptRoot 'Configure-AndroidDevice.ps1') -Device Usb -Port $Port
Write-Host 'API de registro comprobada y túnel USB confirmado.'
Write-Host 'Ahora sincroniza Gradle y ejecuta app en ese teléfono desde Android Studio.'
Write-Host 'Tras desconectar o reiniciar el teléfono, repite este comando. La computadora y el servidor deben permanecer encendidos.'

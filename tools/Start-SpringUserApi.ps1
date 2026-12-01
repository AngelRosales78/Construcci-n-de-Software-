param(
    [string]$DatabaseUrl = 'jdbc:postgresql://127.0.0.1:55432/sprint3_demo_validation',
    [string]$DatabaseUser = 'postgres',
    [string]$AuthBaseUrl = 'http://127.0.0.1:58020/api/v1/',
    [ValidateRange(1,65535)][int]$Port = 58030,
    [switch]$ConnectWeb
)
$ErrorActionPreference='Stop'
$springRepo=(Resolve-Path (Split-Path $PSScriptRoot -Parent)).Path
$springJar=Join-Path $springRepo 'backend-spring/target/user-api-0.1.0.jar'
$springRuntime=Join-Path $springRepo '.findscore-runtime'
$springStateFile=Join-Path $springRuntime 'spring-user-api.json'
$springJavaHome=$env:JAVA_HOME
if (!$springJavaHome) {$springJavaHome='C:/Program Files/Java/jdk-17'}
$springJava=Join-Path $springJavaHome 'bin/java.exe'
if (!(Test-Path -LiteralPath $springJava)) {throw 'Configura JAVA_HOME con Java 17 o superior.'}
if (!(Test-Path -LiteralPath $springJar)) {throw 'Primero ejecuta mvn package dentro de backend-spring.'}
New-Item -ItemType Directory -Path $springRuntime -Force | Out-Null
function Test-SpringPort([int]$number) {
    $socket=[Net.Sockets.TcpClient]::new()
    try {$socket.Connect('127.0.0.1',$number);return $true} catch {return $false} finally {$socket.Dispose()}
}
if (Test-SpringPort $Port) {
    if (!(Test-Path -LiteralPath $springStateFile)) {throw 'El puerto está ocupado por un proceso que este script no administra.'}
    $springSaved=Get-Content -LiteralPath $springStateFile -Raw | ConvertFrom-Json
    $springExisting=Get-CimInstance Win32_Process -Filter ("ProcessId = "+$springSaved.process_id)
    if (!$springExisting -or $springSaved.repo -ne $springRepo -or $springSaved.port -ne $Port -or !$springExisting.CommandLine.Contains($springJar)) {
        throw 'No se pudo verificar que el puerto pertenezca a este servidor Spring.'
    }
    if ($springSaved.database_url -ne $DatabaseUrl -or $springSaved.auth_base_url -ne $AuthBaseUrl -or $springSaved.database_user -ne $DatabaseUser) {
        throw 'El servidor activo usa otra configuración. Revísala antes de volver a iniciarlo.'
    }
} else {
    $springEnvironment=@{SPRING_DATABASE_URL=$DatabaseUrl;SPRING_DATABASE_USER=$DatabaseUser;
        FINDSCORE_AUTH_BASE_URL=$AuthBaseUrl;SERVER_PORT=[string]$Port;SERVER_ADDRESS='127.0.0.1';
        FINDSCORE_ALLOWED_ORIGINS='http://127.0.0.1:55193'}
    $springPrevious=@{}
    try {
        foreach($key in $springEnvironment.Keys) {
            $springPrevious[$key]=[Environment]::GetEnvironmentVariable($key,'Process')
            [Environment]::SetEnvironmentVariable($key,$springEnvironment[$key],'Process')
        }
        $springChild=Start-Process -FilePath $springJava -ArgumentList @('-jar',('"'+$springJar+'"')) -WorkingDirectory (Join-Path $springRepo 'backend-spring') -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $springRuntime 'spring.out.log') -RedirectStandardError (Join-Path $springRuntime 'spring.err.log')
        @{process_id=$springChild.Id;repo=$springRepo;port=$Port;database_url=$DatabaseUrl;database_user=$DatabaseUser;auth_base_url=$AuthBaseUrl} | ConvertTo-Json | Set-Content -LiteralPath $springStateFile -Encoding UTF8
    } finally {
        foreach($key in $springPrevious.Keys) {[Environment]::SetEnvironmentVariable($key,$springPrevious[$key],'Process')}
    }
}
$springReady=$false
for($attempt=0;$attempt -lt 60;$attempt++) {
    try {
        $springHealth=Invoke-RestMethod -Uri "http://127.0.0.1:$Port/health" -TimeoutSec 2
        if ($springHealth.status -eq 'UP') {$springReady=$true;break}
    } catch {}
    Start-Sleep -Milliseconds 500
}
if (!$springReady) {throw 'Spring no quedó listo. Revisa .findscore-runtime/spring.err.log y spring.out.log.'}
if ($ConnectWeb) {
    # Use the existing local presentation web only after verifying its process identity.
    $springPresentation=Join-Path (Split-Path $springRepo -Parent) 'presentation_runtime_sprint3'
    $springWebStateFile=Join-Path $springPresentation 'processes.json'
    if (!(Test-Path -LiteralPath $springWebStateFile)) {throw 'Spring está listo. Para conectar otra web, inicia Vite con VITE_USER_DATA_API_URL.'}
    $springWebState=Get-Content -LiteralPath $springWebStateFile -Raw | ConvertFrom-Json
    $springWebProcess=Get-CimInstance Win32_Process -Filter ("ProcessId = "+$springWebState.web)
    if ((Resolve-Path $springWebState.repo).Path -ne $springRepo -or !$springWebProcess -or
        !$springWebProcess.CommandLine.Contains('vite') -or !$springWebProcess.CommandLine.Contains('55193')) {
        throw 'Spring está listo, pero no se identificó la web esperada. No se detuvo ningún proceso.'
    }
    $springOldApi=$env:VITE_API_URL; $springOldData=$env:VITE_USER_DATA_API_URL
    try {
        $env:VITE_API_URL=$AuthBaseUrl.TrimEnd('/')
        $env:VITE_USER_DATA_API_URL="http://127.0.0.1:$Port/api/v1"
        Stop-Process -Id $springWebState.web
        $springNode=(Get-Command node -ErrorAction Stop).Source
        $springWeb=Start-Process -FilePath $springNode -ArgumentList 'node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','55193','--strictPort' -WorkingDirectory (Join-Path $springRepo 'frontend') -WindowStyle Hidden -RedirectStandardOutput (Join-Path $springPresentation 'web.out') -RedirectStandardError (Join-Path $springPresentation 'web.err') -PassThru
        $springWebState.web=$springWeb.Id
        $springWebState | ConvertTo-Json | Set-Content -LiteralPath $springWebStateFile -Encoding UTF8
    } finally {
        [Environment]::SetEnvironmentVariable('VITE_API_URL',$springOldApi,'Process')
        [Environment]::SetEnvironmentVariable('VITE_USER_DATA_API_URL',$springOldData,'Process')
    }
    Write-Host 'La web usa Spring para catálogo y favoritos; el resto continúa en Django.'
}
Write-Host "Spring listo en http://127.0.0.1:$Port. Cuentas y datos existentes conservados."

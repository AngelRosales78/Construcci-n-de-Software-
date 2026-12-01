# Resume the existing database and accounts without importing snapshots or reseeding users.
$ErrorActionPreference='Stop'
$resumeRepo=(Resolve-Path (Split-Path $PSScriptRoot -Parent)).Path
$resumeRoot=Split-Path $resumeRepo -Parent
$resumeState=Join-Path $resumeRoot 'presentation_runtime_sprint3'
$resumePython=Join-Path $resumeRoot 'validation_env/Scripts/python.exe'
$resumePg=Join-Path $resumeRoot 'validation_postgres'
$resumeRedis=Join-Path $resumeRoot 'validation_redis'
function Test-ResumePort([int]$port) {
    $socket=[Net.Sockets.TcpClient]::new()
    try {$socket.Connect('127.0.0.1',$port);return $true} catch {return $false} finally {$socket.Dispose()}
}
if (!(Test-ResumePort 55432)) {
    $starter=Start-Process -FilePath "$resumePg/pgsql/bin/pg_ctl.exe" -ArgumentList @('-D',('"'+"$resumePg/data"+'"'),'-l',('"'+"$resumePg/presentation.log"+'"'),'-o','"-h 127.0.0.1 -p 55432"','-w','start') -WindowStyle Hidden -PassThru
    if (!$starter.WaitForExit(45000) -or $starter.ExitCode -ne 0) {throw 'No se pudo reanudar la base local.'}
}
if (!(Test-ResumePort 56379)) {Start-Process -FilePath "$resumeRedis/redis-server.exe" -ArgumentList 'validation.conf' -WorkingDirectory $resumeRedis -WindowStyle Hidden | Out-Null}
$env:USE_POSTGRES='True';$env:DB_HOST='127.0.0.1';$env:DB_PORT='55432';$env:DB_USER='postgres';$env:DB_PASSWORD='';$env:DB_NAME='sprint3_demo_validation'
$env:REDIS_URL='redis://127.0.0.1:56379/0';$env:PYTHONPATH=$resumeState;$env:DJANGO_SETTINGS_MODULE='sprint3_settings';$env:FRONTEND_URL='http://127.0.0.1:55193'
. (Join-Path $PSScriptRoot 'Load-Assistant-Provider.ps1')
. (Join-Path $PSScriptRoot 'Load-MercadoPago-Test.ps1')
Push-Location (Join-Path $resumeRepo 'backend')
try {& $resumePython -B manage.py migrate --noinput;if ($LASTEXITCODE -ne 0) {throw 'No se aplicó la actualización de la base.'}} finally {Pop-Location}
$stateFile=Join-Path $resumeState 'processes.json'
$state=Get-Content -LiteralPath $stateFile -Raw | ConvertFrom-Json
if ((Resolve-Path $state.repo).Path -ne $resumeRepo) {throw 'El registro pertenece a otra carpeta.'}
if (!(Test-ResumePort 58020)) {
    $process=Start-Process -FilePath $resumePython -ArgumentList '-B','-m','waitress','--listen=127.0.0.1:58020','--threads=4','config.wsgi:application' -WorkingDirectory (Join-Path $resumeRepo 'backend') -WindowStyle Hidden -RedirectStandardOutput (Join-Path $resumeState 'api-reload.out') -RedirectStandardError (Join-Path $resumeState 'api-reload.err') -PassThru
    $state.api=$process.Id
}
if (!(Test-ResumePort 55193)) {
    $env:VITE_API_URL='http://127.0.0.1:58020/api/v1'
    $node=(Get-Command node -ErrorAction Stop).Source
    $process=Start-Process -FilePath $node -ArgumentList 'node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','55193','--strictPort' -WorkingDirectory (Join-Path $resumeRepo 'frontend') -WindowStyle Hidden -RedirectStandardOutput (Join-Path $resumeState 'web.out') -RedirectStandardError (Join-Path $resumeState 'web.err') -PassThru
    $state.web=$process.Id
}
# A live API does not mean the export queue is being processed. Adopt only a
# worker from this project's Python environment; never stop a reused PID.
$reportCandidates=@(Get-CimInstance Win32_Process -Filter "Name='python.exe'" | Where-Object {
    $_.ExecutablePath -eq $resumePython -and $_.CommandLine -match 'manage\.py["\s]+report_worker(?:\s|$)'
})
if ($reportCandidates.Count) {
    $state.reports=$reportCandidates[0].ProcessId
} else {
    $process=Start-Process -FilePath $resumePython -ArgumentList '-B','manage.py','report_worker' -WorkingDirectory (Join-Path $resumeRepo 'backend') -WindowStyle Hidden -RedirectStandardOutput (Join-Path $resumeState 'reports.out') -RedirectStandardError (Join-Path $resumeState 'reports.err') -PassThru
    $state.reports=$process.Id
}
$state | ConvertTo-Json | Set-Content -LiteralPath $stateFile -Encoding UTF8
Write-Host 'Plataforma reanudada conservando las cuentas y los datos existentes.'

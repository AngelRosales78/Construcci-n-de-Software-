# Prepara la base PostgreSQL del servidor compartido con los datos versionados en docs/datos.
# Se ejecuta una vez (o para recargar datos). No crea cuentas ni toca .env.
param([string]$Python)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
if (!$Python) {
    $Python = @((Join-Path $root '.venv/Scripts/python.exe'), (Join-Path (Split-Path -Parent $root) 'Script 2/.venv/Scripts/python.exe')) |
        Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
}
if (!$Python) { throw 'No se encontró Python. Indícalo con -Python.' }
# docker escribe avisos en stderr; en PowerShell 5.1 no deben detener el script.
# Reutiliza sp500_postgres y sp500_redis si ya existen (aunque se crearan desde otra carpeta).
$previousPreference = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
$composeExit = 0
foreach ($service in 'postgres', 'redis') {
    $name = "sp500_$service"
    $exists = & docker ps -a --filter "name=^/$name$" --format '{{.Names}}' 2>$null
    if ($exists -eq $name) { & docker start $name 2>&1 | Out-Null }
    else { & docker compose -f (Join-Path $root 'docker-compose.yml') up -d $service 2>&1 | Out-Null }
    if ($LASTEXITCODE -ne 0) { $composeExit = $LASTEXITCODE }
}
$ErrorActionPreference = $previousPreference
if ($composeExit -ne 0) { throw 'No se pudo iniciar PostgreSQL/Redis. Abre Docker Desktop y repite.' }
for ($i = 0; $i -lt 30; $i++) { $ErrorActionPreference = 'Continue'; docker exec sp500_postgres pg_isready -U sp500_user -d sp500_platform *> $null; $ErrorActionPreference = $previousPreference; if ($LASTEXITCODE -eq 0) { break }; Start-Sleep 2 }

$packages = Join-Path $root '.server-packages'
if (Test-Path -LiteralPath $packages) { $env:PYTHONPATH = $packages }
# Crea .env con la clave secreta estable si todavía no existe.
& $Python (Join-Path $PSScriptRoot 'run_android_backend.py') --init-env
if ($LASTEXITCODE -ne 0) { throw 'No se pudo crear .env.' }
Push-Location (Join-Path $root 'backend')
try {
    function Run([string]$label, [string[]]$arguments) {
        Write-Host "== $label"
        & $Python -B manage.py @arguments
        if ($LASTEXITCODE -ne 0) { throw "Falló: $label" }
    }
    $d = '../docs/datos'
    Run 'migraciones' @('migrate', '--noinput')
    Run 'catálogo' @('import_company_catalog', "$d/catalogo_sp500.csv")
    if (Test-Path "$d/company_profiles.json") { Run 'perfiles' @('import_company_profiles', "$d/company_profiles.json") }
    Run 'balance MSFT' @('import_market_data', '--metrics', "$d/MSFT_balance_2024.csv", '--source', 'SEC FY2024 y métricas históricas derivadas')
    foreach ($t in 'GOOGL', 'META') { Run "métricas $t" @('import_company_metrics', "$d/sprint3/$t-metrics.json") }
    Run 'precios MSFT' @('import_market_data', '--prices', "$d/MSFT_cierres_5y.csv", '--source', 'Yahoo Finance; cierres ajustados MSFT; snapshot 12-10-2026', '--preserve-refreshed')
    foreach ($inv in "$d/sprint2_disponibilidad_MSFT.json", "$d/sprint3/GOOGL-annual.json", "$d/sprint3/META-annual.json") { Run "anual $inv" @('import_annual_financials', $inv) }
    foreach ($t in 'MSFT', 'GOOGL', 'META') {
        $source = (Get-Content -Raw "$d/sprint3/$t-prices-source.json" | ConvertFrom-Json).source
        Run "histórico $t" @('import_market_data', '--prices', "$d/sprint3/$t-prices.csv", '--source', $source, '--preserve-refreshed')
    }
    Run 'precios del catálogo' @('import_catalog_prices', "$d/catalog_prices.json.gz")
    Run 'estados financieros' @('import_provider_financials', "$d/catalog_financials.json.gz", '--prices', "$d/catalog_prices.json.gz")
    # Balances 10-K de la SEC con fechas completas: el comparador solo empareja ejercicios con el mismo inicio y cierre.
    # Reemplazan la fila del proveedor del mismo año; los años sin 10-K conservan la del proveedor.
    $sec = @(Get-ChildItem "$d/empresas" -Filter '*-annual.json' | ForEach-Object { "$d/empresas/$($_.Name)" })
    if ($sec.Count) { Run "balances SEC ($($sec.Count) empresas)" (@('import_annual_financials', '--skip-invalid') + $sec) }
    if (Test-Path "$d/altman_references.json") { Run 'Altman' @('import_altman_references', "$d/altman_references.json", '--prices', "$d/catalog_prices.json.gz") }
    if (Test-Path "$d/altman_sec_references.json.gz") { Run 'Altman SEC' @('import_altman_references', "$d/altman_sec_references.json.gz", '--prices', "$d/catalog_prices.json.gz") }
    $audit = @('audit_financial_availability', "$d/catalog_financials.json.gz", '--prices', "$d/catalog_prices.json.gz")
    if (Test-Path "$d/altman_sec_revision.json") { $audit += @('--sec-review', "$d/altman_sec_revision.json") }
    Run 'diagnóstico' $audit
    Run 'búsqueda' @('preload_search')
} finally { Pop-Location }
Write-Host 'Base lista. Crea tu cuenta en la app o la web; para administrador usa run_android_backend.py --grant-admin USUARIO.'

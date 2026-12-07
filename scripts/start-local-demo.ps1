$ErrorActionPreference = 'Stop'
$RepoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $RepoRoot

$EnvFile = Join-Path $RepoRoot '.env.test'
if (-not (Test-Path $EnvFile)) {
    throw "Missing .env.test in $RepoRoot"
}

Get-Content $EnvFile | ForEach-Object {
    if ($_ -match '^([^#=]+)=(.*)$') {
        [System.Environment]::SetEnvironmentVariable($matches[1].Trim(), $matches[2].Trim(), 'Process')
    }
}

$env:PGPASSWORD = $env:TEST_DATASOURCE_PASSWORD
$dbInfo = psql -h 127.0.0.1 -p 5432 -U $env:TEST_DATASOURCE_USERNAME -d reve_shop_v2_test -t -A -c "SELECT current_database() || ':' || current_user;"
if ($LASTEXITCODE -ne 0 -or $dbInfo.Trim() -ne 'reve_shop_v2_test:reve_test_app') {
    throw "Database identity check failed: $dbInfo"
}
Write-Host "[OK] Database verified: $dbInfo"

$busy = netstat -ano | Select-String ":8080\s|:8081\s" | Select-String "LISTENING"
if ($busy) {
    throw "Port 8080 or 8081 is already in use. Stop existing process first."
}

$JarPath = Join-Path $RepoRoot 'backend\target\reve-shop-backend-1.0.0.jar'
if (-not (Test-Path $JarPath)) {
    throw "Backend JAR not found: $JarPath"
}

$PidFile = Join-Path $env:TEMP 'reve-local-demo-pids.json'
$BackendLog = Join-Path $env:TEMP 'reve-backend-8081.log'
$FrontendLog = Join-Path $env:TEMP 'reve-frontend-8080.log'

$backendProc = Start-Process -FilePath 'java' -ArgumentList @(
    '-jar', $JarPath,
    '--spring.profiles.active=test',
    '--spring.config.additional-location=file:backend/src/test/resources/application-test.yml',
    '--server.port=8081'
) -WorkingDirectory $RepoRoot -RedirectStandardOutput $BackendLog -RedirectStandardError ($BackendLog + '.err') -PassThru -WindowStyle Hidden

$frontendProc = Start-Process -FilePath 'node' -ArgumentList @('scripts/local-server.mjs') `
    -WorkingDirectory $RepoRoot -RedirectStandardOutput $FrontendLog -RedirectStandardError ($FrontendLog + '.err') -PassThru -WindowStyle Hidden

@{
    backendPid  = $backendProc.Id
    frontendPid = $frontendProc.Id
    startedAt   = (Get-Date).ToString('o')
} | ConvertTo-Json | Set-Content -Path $PidFile -Encoding UTF8

Write-Host "Waiting for Backend (8081) and Frontend Proxy (8080)..."
$ready = $false
for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Seconds 1
    try {
        $b = Invoke-WebRequest -Uri 'http://127.0.0.1:8081/api/v1/branches' -UseBasicParsing -TimeoutSec 2
        $f = Invoke-WebRequest -Uri 'http://127.0.0.1:8080/' -UseBasicParsing -TimeoutSec 2
        if ($b.StatusCode -eq 200 -and $f.StatusCode -eq 200) {
            $ready = $true
            break
        }
    } catch {}
}

if (-not $ready) {
    & (Join-Path $PSScriptRoot 'stop-local-demo.ps1')
    throw "REVE local runtime failed to become ready within 30s. Check $BackendLog"
}

Write-Host ""
Write-Host "=== REVE LOCAL DEMO READY ==="
Write-Host "Storefront URL : http://127.0.0.1:8080/"
Write-Host "Admin URL      : http://127.0.0.1:8080/admin/login.html"
Write-Host "Backend API    : http://127.0.0.1:8081"
Write-Host "PIDs tracked   : Backend=$($backendProc.Id), Frontend=$($frontendProc.Id) ($PidFile)"

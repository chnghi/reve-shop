$ErrorActionPreference = 'SilentlyContinue'
$PidFile = Join-Path $env:TEMP 'reve-local-demo-pids.json'

if (Test-Path $PidFile) {
    $data = Get-Content $PidFile -Raw | ConvertFrom-Json
    foreach ($p in @($data.backendPid, $data.frontendPid)) {
        if ($p -and (Get-Process -Id $p -ErrorAction SilentlyContinue)) {
            Stop-Process -Id $p -Force -ErrorAction SilentlyContinue
            Write-Host "[STOPPED] PID $p"
        }
    }
    Remove-Item $PidFile -Force -ErrorAction SilentlyContinue
} else {
    Write-Host "No REVE PID file found at $PidFile"
}

$listening = netstat -ano | Select-String ":8080\s|:8081\s" | Select-String "LISTENING"
if ($listening) {
    Write-Warning "Remaining LISTENING sockets detected:"
    $listening
} else {
    Write-Host "[OK] Ports 8080 and 8081 are released."
}

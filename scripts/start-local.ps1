$ErrorActionPreference = "Stop"

Set-Location (Split-Path -Parent $PSScriptRoot)

Write-Host "Updating local dependencies and database..." -ForegroundColor Cyan
pnpm setup:local
if ($LASTEXITCODE -ne 0) {
  throw "Local setup failed. The API and frontend were not started."
}

$connections = Get-NetTCPConnection -LocalPort 5000 -ErrorAction SilentlyContinue
if ($connections) {
  $processIds = $connections |
    Select-Object -ExpandProperty OwningProcess -Unique |
    Where-Object { $_ -and $_ -ne $PID }

  foreach ($processId in $processIds) {
    $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
    if ($process) {
      Write-Host "Stopping old process on port 5000: $($process.ProcessName) ($processId)" -ForegroundColor Yellow
      Stop-Process -Id $processId -Force
    }
  }
}

Write-Host "Starting E-Diwan on http://localhost:5000 ..." -ForegroundColor Green
pnpm dev
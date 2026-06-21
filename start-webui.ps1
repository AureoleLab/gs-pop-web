$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location -LiteralPath $projectRoot

Write-Host "Starting GS POP Web UI from $projectRoot" -ForegroundColor Cyan

if (!(Test-Path -LiteralPath (Join-Path $projectRoot 'node_modules'))) {
  Write-Host "Installing dependencies with Corepack pnpm..." -ForegroundColor Yellow
  corepack pnpm install
}

$url = 'http://127.0.0.1:5173'
Write-Host "Opening $url" -ForegroundColor Green
Start-Process $url

Write-Host "Vite dev server is running. Close this PowerShell window or press Ctrl+C to stop." -ForegroundColor Cyan
corepack pnpm dev

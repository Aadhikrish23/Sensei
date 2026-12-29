# Sensei inside a development Hina, on a throwaway database. Test accounts only.
# Test accounts for this throwaway copy: owner@sensei.test and second@sensei.test, password sensei-dev-only-2026
#   powershell -ExecutionPolicy Bypass -File scripts\dev-hina.ps1   then open http://localhost:5180
# Uses its own port, so an installed Hina (4100) can keep running.
param([string]$Hina = 'E:\Hina', [int]$Port = 4150)
$sensei = Split-Path $PSScriptRoot

npm --prefix "$sensei\Frontend" run build:hina
if ($LASTEXITCODE -ne 0) { throw 'The screens did not build' }

# One per checkout: the link inside points at this checkout's Backend.
$modules = Join-Path $env:TEMP "sensei-hina-modules-$(Split-Path $sensei -Leaf)"
New-Item -ItemType Directory -Force $modules | Out-Null
if (-not (Test-Path "$modules\sensei")) { New-Item -ItemType Junction -Path "$modules\sensei" -Target "$sensei\Backend" | Out-Null }

# Also one per checkout: a migration file that differs by so much as a line ending is refused.
$database = 'sensei_hina_' + ((Split-Path $sensei -Leaf) -replace '\W', '_').ToLower()
& "$Hina\scripts\dev-db.ps1" start
& 'C:\Program Files\PostgreSQL\17\bin\psql.exe' -h 127.0.0.1 -p 55432 -U hina_admin -d postgres -c "create database $database" 2>$null | Out-Null

$env:HINA_DATABASE_URL = "postgresql://hina_admin@127.0.0.1:55432/$database"
$env:HINA_SECRET = 'dev-only-secret-for-the-throwaway-database'
$env:HINA_MODULES_DIR = $modules
$env:HINA_FILES_DIR = Join-Path $env:TEMP 'sensei-hina-files'
$env:HINA_ALLOW_SIGNUP = '1'
$env:PORT = "$Port"
$env:HINA_HOST_URL = "http://127.0.0.1:$Port"

$server = Start-Process -PassThru -NoNewWindow -FilePath 'cmd' -ArgumentList '/c', 'corepack pnpm --filter @hina/host dev' -WorkingDirectory $Hina
try {
  Set-Location $Hina
  corepack pnpm --filter '@hina/shell' dev
} finally {
  taskkill /T /F /PID $server.Id | Out-Null
}

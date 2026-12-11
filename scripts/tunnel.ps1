# Публичный адрес BFF для проверки с телефона (Expo Go + tunnel).
# Запуск: powershell -ExecutionPolicy Bypass -File scripts/tunnel.ps1

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

if (-not (Get-Command cloudflared -ErrorAction SilentlyContinue)) {
    Write-Host "cloudflared не найден."
    Write-Host "Установите: winget install --id Cloudflare.cloudflared"
    Write-Host "Или задеплойте server/ на Render (см. README, раздел 4)."
    exit 1
}

$log = Join-Path $env:TEMP "cloudflared-medtech.log"
Remove-Item $log -ErrorAction SilentlyContinue

Write-Host "Поднимаю туннель к http://localhost:8787 ..."
Start-Process cloudflared -ArgumentList "tunnel", "--url", "http://localhost:8787", "--no-autoupdate" `
    -RedirectStandardError $log -WindowStyle Hidden

$url = $null
for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Seconds 1
    if (Test-Path $log) {
        $match = Select-String -Path $log -Pattern "https://[a-z0-9-]+\.trycloudflare\.com" | Select-Object -First 1
        if ($match) {
            $url = $match.Matches[0].Value
            break
        }
    }
}

if (-not $url) {
    Write-Host "Не удалось получить адрес туннеля. Откройте лог: $log"
    Write-Host "В некоторых сетях *.trycloudflare.com не резолвится — используйте Render: docs/DEPLOY.md"
    exit 1
}

$envFile = Join-Path $root "mobile\.env"
"EXPO_PUBLIC_API_URL=$url" | Set-Content -Path $envFile -Encoding utf8

Write-Host ""
Write-Host "BFF доступен: $url"
Write-Host "Записан в mobile\.env"
Write-Host ""
Write-Host "Дальше:"
Write-Host "  1) npm run server        (если ещё не запущен)"
Write-Host "  2) npm run mobile:tunnel"
Write-Host "  3) откройте exp:// ссылку на iPhone и Android"
Write-Host ""
Write-Host "Туннель и компьютер должны работать всё время проверки."

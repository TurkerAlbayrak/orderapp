# OrderApp Mobil Başlatma (Windows)
# Kullanım: mobile klasöründe  .\start.ps1

$ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object {
    $_.InterfaceAlias -notmatch 'Loopback' -and $_.IPAddress -notlike '169.254*'
} | Select-Object -First 1).IPAddress

Write-Host ""
Write-Host "=== OrderApp Mobil ===" -ForegroundColor Cyan
Write-Host "PC IP: $ip"
Write-Host "Backend once calismali: npm run dev:backend" -ForegroundColor Yellow
Write-Host ""

# .env dosyasini guncelle
@"
EXPO_PUBLIC_API_URL=http://${ip}:3001/api
EXPO_PUBLIC_SOCKET_URL=http://${ip}:3001
"@ | Set-Content -Path ".env" -Encoding UTF8

Write-Host ".env guncellendi -> http://${ip}:3001" -ForegroundColor Green
Write-Host ""
Write-Host "Expo LAN modunda baslatiliyor..." -ForegroundColor Cyan
Write-Host "Telefon ve PC ayni Wi-Fi'de olmali!" -ForegroundColor Yellow
Write-Host ""

npx expo start --lan -c --port 8082

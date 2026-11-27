@echo off
chcp 65001 > nul
cd /d "%~dp0"

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$html = Get-Content -Raw -Encoding UTF8 'index.html';" ^
  "$css = Get-Content -Raw -Encoding UTF8 'style.css';" ^
  "$html = $html -replace '<link[^>]*href=[\""\'']style\.css[\""\''][^>]*>', ('<style>' + $css + '</style>');" ^
  "$files = @('dlc\dlc_cities.js','dlc\dlc_houses.js','dlc\dlc_materials.js','dlc\dlc_boilers.js','dlc\dlc_emitters.js','engine.js','render\render_house.js','render\render_ui.js','render\render_boiler.js','render\render_emitters.js','render\render_report.js','app.js');" ^
  "$js = ($files | ForEach-Object { Get-Content -Raw -Encoding UTF8 $_ }) -join \"`r`n\";" ^
  "if (Test-Path 'qr.png') { $b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes('qr.png')); $js = $js.Replace('new URL(''qr.png'', window.location.href).href', ('''data:image/png;base64,' + $b64 + '''')); }" ^
  "$html = [regex]::Replace($html, '<script[^>]*src=[\""\''][^\""\'']+[\""\''][^>]*>\s*</script>', '');" ^
  "$html = $html -replace '</body>', ('<script>' + $js + '</script></body>');" ^
  "[System.IO.File]::WriteAllText((Join-Path (Get-Location) 'TeploHod_v3_Offline.html'), $html, [System.Text.UTF8Encoding]::new($false));"

echo Готово! Создан файл: %~dp0TeploHod_v3_Offline.html
pause

@echo off
chcp 65001 > nul
cd /d "%~dp0"

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$html = Get-Content -Raw -Encoding UTF8 'index.html';" ^
  "$css = Get-Content -Raw -Encoding UTF8 'style.css';" ^
  "$html = $html -replace '<link[^>]*href=[\""\'']style\.css[\""\''][^>]*>', ('<style>' + $css + '</style>');" ^
  "$files = @('dlc\dlc_cities.js','dlc\dlc_houses.js','dlc\dlc_materials.js','dlc\dlc_boilers.js','engine.js','render\render_house.js','render\render_ui.js','render\render_boiler.js','render\render_report.js','app.js');" ^
  "$js = ($files | ForEach-Object { Get-Content -Raw -Encoding UTF8 $_ }) -join \"`r`n\";" ^
  "$html = [regex]::Replace($html, '<script[^>]*src=[\""\''][^\""\'']+[\""\''][^>]*>\s*</script>', '');" ^
  "$html = $html -replace '</body>', ('<script>' + $js + '</script></body>');" ^
  "[System.IO.File]::WriteAllText((Join-Path (Get-Location) 'Warm_v2_Offline.html'), $html, [System.Text.UTF8Encoding]::new($false));"

echo Готово! Создан файл: %~dp0Warm_v2_Offline.html
pause

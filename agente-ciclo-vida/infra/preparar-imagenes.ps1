<#
  F7 · Arma infra\.build con SOLO los archivos que necesitan las imágenes (lista blanca) y, si se pide,
  las construye en Azure Container Registry con ACR Tasks (no hace falta Docker local).

  Uso:
    .\infra\preparar-imagenes.ps1                       # solo arma infra\.build y lo revisa
    .\infra\preparar-imagenes.ps1 -Acr crhacktrazabdcp26 -Tag v1   # además construye y sube las 2 imágenes

  Nunca copia local.settings.json, estado\, eventos\, .azurite\ ni capturas: solo dist, skills y documentos de demo.
#>
param(
  [string]$Acr,
  [string]$Tag = (Get-Date -Format 'yyyyMMdd-HHmm')
)
$ErrorActionPreference = 'Stop'
$agente = Split-Path $PSScriptRoot -Parent            # D:\Hackaton\agente-ciclo-vida
$raiz = Split-Path $agente -Parent                    # D:\Hackaton
$build = Join-Path $PSScriptRoot '.build'

# 1. Compilar el agente
Push-Location $agente
try { npm.cmd run build; if ($LASTEXITCODE -ne 0) { throw 'npm run build falló' } } finally { Pop-Location }

# 2. Contexto limpio
if (Test-Path $build) { Remove-Item -Recurse -Force $build }
New-Item -ItemType Directory -Force "$build\app", "$build\skills\revision-pr", "$build\skills\matriz-release", "$build\recursos", "$build\e2e" | Out-Null

Copy-Item "$agente\package.json", "$agente\package-lock.json" "$build\app\"
Copy-Item -Recurse "$agente\dist" "$build\app\dist"
Get-ChildItem "$build\app\dist" -Recurse -Filter *.map | Remove-Item
# F11: generador del dashboard para el job de Calidad (sin index.html ni datos.json locales)
New-Item -ItemType Directory -Force "$build\app\dashboard" | Out-Null
foreach ($f in 'generar.js', 'calidad.js', 'calidad.config.json', 'plantilla.html') { Copy-Item "$agente\dashboard\$f" "$build\app\dashboard\" }
Copy-Item "$raiz\.claude\skills\revision-pr\SKILL.md" "$build\skills\revision-pr\"
Copy-Item "$raiz\.claude\skills\matriz-release\SKILL.md" "$build\skills\matriz-release\"
Copy-Item "$raiz\AGENTS.md" "$build\recursos\"
Get-ChildItem "$raiz\recursos" -File -Filter '*.md' | Where-Object { $_.Name -match '^0[1-5]-' } | Copy-Item -Destination "$build\recursos\"
foreach ($f in 'casos-rf-vta-12.js', 'evidencia.js', 'mock-api.js', 'package.json', 'package-lock.json') {
  Copy-Item "$raiz\recursos\evidencias\e2e\$f" "$build\e2e\"
}
Copy-Item "$PSScriptRoot\docker\Dockerfile.worker", "$PSScriptRoot\docker\Dockerfile.e2e" $build

# 3. Control: ningún secreto conocido dentro del contexto
$prohibidos = @()
$ls = Join-Path $agente 'local.settings.json'
if (Test-Path $ls) { $h = (Get-Content $ls -Raw | ConvertFrom-Json).Values.HOOK_SECRET; if ($h) { $prohibidos += $h } }
if ($env:SQL_PASSWORD_DEV) { $prohibidos += $env:SQL_PASSWORD_DEV }
$hallazgos = 0
foreach ($archivo in Get-ChildItem $build -Recurse -File) {
  $texto = [IO.File]::ReadAllText($archivo.FullName)
  foreach ($s in $prohibidos) { if ($texto.Contains($s)) { Write-Warning "Secreto encontrado en $($archivo.FullName)"; $hallazgos++ } }
}
if ($hallazgos) { throw "Se encontraron $hallazgos secretos en el contexto: no se construye." }
$n = (Get-ChildItem $build -Recurse -File).Count
Write-Host "Contexto listo: $build ($n archivos, 0 secretos)."

# 4. Construir en ACR (opcional)
if ($Acr) {
  az acr build -r $Acr -t "agente-worker:$Tag" -f "$build\Dockerfile.worker" $build --only-show-errors
  if ($LASTEXITCODE -ne 0) { throw 'az acr build (worker) falló' }
  az acr build -r $Acr -t "agente-e2e:$Tag" -f "$build\Dockerfile.e2e" $build --only-show-errors
  if ($LASTEXITCODE -ne 0) { throw 'az acr build (e2e) falló' }
  Write-Host "Imágenes: $Acr.azurecr.io/agente-worker:$Tag y $Acr.azurecr.io/agente-e2e:$Tag"
}

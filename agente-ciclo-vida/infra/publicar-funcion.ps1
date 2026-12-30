<#
  F7 híbrido · Publica la Function (solo encola) en hktraz-func-dcp26.
  Paquete mínimo (dist + dependencias de producción) y zip con rutas "/" (el zip de PowerShell 5.1 usa "\" y en
  Linux la Function no encuentra dist/src/functions/*.js). "func azure functionapp publish" se colgaba con 196 MB.
#>
$ErrorActionPreference = 'Stop'
if ((az account show --query id -o tsv) -ne '823e3949-7c5f-4e45-9d8c-9ee06090b0a6') { throw 'Azure CLI apunta a otra suscripción.' }
$a = Split-Path $PSScriptRoot -Parent
$pub = Join-Path $PSScriptRoot '.publicar'; $zip = Join-Path $PSScriptRoot 'funcion.zip'
Push-Location $a; try { npm.cmd run build; if ($LASTEXITCODE) { throw 'build' } } finally { Pop-Location }
if (Test-Path $pub) { Remove-Item -Recurse -Force $pub }
New-Item -ItemType Directory $pub | Out-Null
Copy-Item "$a\host.json", "$a\package.json", "$a\package-lock.json" $pub
Copy-Item -Recurse "$a\dist" "$pub\dist"; Get-ChildItem "$pub\dist" -Recurse -Filter *.map | Remove-Item
Push-Location $pub; try { npm.cmd ci --omit=dev --no-audit --no-fund --loglevel=error } finally { Pop-Location }
Remove-Item $zip -ErrorAction SilentlyContinue
python -c "import os,sys,zipfile; s,d=sys.argv[1],sys.argv[2]; z=zipfile.ZipFile(d,'w',zipfile.ZIP_DEFLATED); [z.write(os.path.join(r,f), os.path.relpath(os.path.join(r,f),s).replace(os.sep,'/')) for r,_,fs in os.walk(s) for f in fs]; z.close()" $pub $zip
az functionapp deployment source config-zip -g rg-hackathon-trazabilidad -n hktraz-func-dcp26 --src $zip --only-show-errors -o none
Start-Sleep 45
az functionapp function list -g rg-hackathon-trazabilidad -n hktraz-func-dcp26 --query "[].name" -o tsv

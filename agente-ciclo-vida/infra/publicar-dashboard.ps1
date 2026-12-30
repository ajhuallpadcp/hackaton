# Sube el dashboard a la Static Web App hktraz-dashboard (plan en recursos\07-plan-dashboard-azure.md). NO usado todavía.
# El token de despliegue NO se guarda en archivos: se lee en cada ejecución del secreto DASHBOARD-SWA-TOKEN del Key Vault
# hktraz-kv-dcp26 (Alexander tiene "Key Vault Secrets Officer"; no hace falta PIM para leerlo).
# Uso:  powershell -File infra\publicar-dashboard.ps1
$ErrorActionPreference = 'Stop'
$raiz = Split-Path $PSScriptRoot -Parent
$salida = Join-Path $raiz 'infra\.dashboard'

# 1) Carpeta limpia solo con lo que se publica (nada de datos.json crudo ni configuración local).
Remove-Item $salida -Recurse -Force -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force $salida | Out-Null
Copy-Item (Join-Path $raiz 'dashboard\index.html') $salida
Copy-Item (Join-Path $raiz 'dashboard\staticwebapp.config.json') $salida
@'
<!DOCTYPE html><html lang="es"><meta charset="utf-8"><title>Sin acceso</title>
<body style="font-family:Segoe UI,Arial;margin:3rem"><h1>Sin acceso</h1>
<p>Tu cuenta no está invitada al dashboard de trazabilidad. Pide acceso a QA (Alexander).</p></body></html>
'@ | Set-Content -Encoding utf8 (Join-Path $salida 'sin-acceso.html')

# 2) Token desde Key Vault, solo en memoria.
$token = az keyvault secret show --vault-name hktraz-kv-dcp26 --name DASHBOARD-SWA-TOKEN --query value -o tsv
if (-not $token) { throw 'No se pudo leer DASHBOARD-SWA-TOKEN del Key Vault.' }

# 3) Publicar con la CLI oficial de Static Web Apps (entorno de producción).
$env:SWA_CLI_DEPLOYMENT_TOKEN = $token
try {
  npx.cmd --yes @azure/static-web-apps-cli@2 deploy $salida --env production --no-use-keychain
} finally {
  Remove-Item Env:\SWA_CLI_DEPLOYMENT_TOKEN -ErrorAction SilentlyContinue
  Remove-Variable token -ErrorAction SilentlyContinue
}

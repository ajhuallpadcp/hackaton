<#
  F7 · Despliegue del agente en Azure, paso a paso. NO ejecutar sin el OK de Alexander y con PIM activo.

  Pasos (en orden; cada uno es idempotente y se puede repetir):
    .\infra\desplegar.ps1 -Paso Validar   # comprueba suscripción y hace what-if (no crea nada)
    .\infra\desplegar.ps1 -Paso Infra     # grupo de recursos + Bicep (imágenes de ejemplo, DRY_RUN=true)
    .\infra\desplegar.ps1 -Paso Secreto   # genera un HOOK-SECRET nuevo en Key Vault y lo copia al portapapeles
    .\infra\desplegar.ps1 -Paso Imagenes  # construye las 2 imágenes en ACR y las asigna a los jobs
    .\infra\desplegar.ps1 -Paso Funcion   # publica la Function (solo recibe y encola)
  Después (a mano, ver infra\LEEME-F7.md): alta de la identidad en Azure DevOps, despliegue del modelo en Foundry,
  cambio de URL del Service Hook y prueba con un PR [DEMO] en DRY_RUN; luego -DryRun false.
#>
param(
  [Parameter(Mandatory)][ValidateSet('Validar', 'Infra', 'Secreto', 'Imagenes', 'Funcion')][string]$Paso,
  [string]$Sufijo = 'dcp26',
  [string]$Region = 'eastus2',
  [string]$Grupo = 'rg-hackathon-trazabilidad',
  [string]$CorreoAlertas,
  [string]$FoundryRecurso = '',
  [string]$FoundryModeloSonnet = '',
  [ValidateSet('true', 'false')][string]$DryRun = 'true',
  [string]$Tag = (Get-Date -Format 'yyyyMMdd-HHmm')
)
$ErrorActionPreference = 'Stop'
$SUSCRIPCION = '823e3949-7c5f-4e45-9d8c-9ee06090b0a6'   # SUSCRIPCIÓN PRUEBAS HACKATON (única permitida)
$agente = Split-Path $PSScriptRoot -Parent
$bicep = Join-Path $PSScriptRoot 'main.bicep'
$nombres = @{ acr = "crhacktrazab$Sufijo"; kv = "kv-hack-trazab-$Sufijo"; func = "func-hack-trazabilidad-$Sufijo" }

# 0. Solo la suscripción de la hackathon
$sub = az account show --query id -o tsv
if ($sub -ne $SUSCRIPCION) { throw "Azure CLI apunta a otra suscripción ($sub). Ejecuta: az account set -s $SUSCRIPCION" }

function Parametros([string]$imgWorker, [string]$imgE2e) {
  if (-not $CorreoAlertas) { throw 'Falta -CorreoAlertas (alertas del presupuesto).' }
  $yo = az ad signed-in-user show --query id -o tsv
  $inicio = (Get-Date -Day 1).AddMonths(1).ToString('yyyy-MM-01')
  $p = @("sufijo=$Sufijo", "location=$Region", "correoAlertas=$CorreoAlertas", "presupuestoInicio=$inicio",
    "dryRun=$DryRun", "foundryRecurso=$FoundryRecurso", "foundryModeloSonnet=$FoundryModeloSonnet", "idUsuarioDespliegue=$yo")
  if ($imgWorker) { $p += "imagenWorker=$imgWorker" }
  if ($imgE2e) { $p += "imagenE2e=$imgE2e" }
  return $p
}

function ImagenesActuales {
  # Conserva las imágenes ya asignadas al redesplegar la infraestructura
  $w = az containerapp job show -g $Grupo -n job-revision-pr --query 'properties.template.containers[0].image' -o tsv 2>$null
  $e = az containerapp job show -g $Grupo -n job-e2e --query 'properties.template.containers[0].image' -o tsv 2>$null
  return @($w, $e)
}

switch ($Paso) {
  'Validar' {
    $existe = az group exists -n $Grupo
    if ($existe -eq 'true') {
      az deployment group what-if -g $Grupo -f $bicep -p (Parametros '' '') --only-show-errors
    } else {
      Write-Host "El grupo $Grupo aún no existe: what-if a nivel de suscripción no aplica; se valida la compilación."
      az bicep build -f $bicep --stdout | Out-Null
      Write-Host 'Bicep compila. Siguiente: -Paso Infra'
    }
  }
  'Infra' {
    az group create -n $Grupo -l $Region --tags proyecto=hackathon-ia demo=true --only-show-errors | Out-Null
    $img = ImagenesActuales
    az deployment group create -g $Grupo -n "f7-$Tag" -f $bicep -p (Parametros $img[0] $img[1]) --only-show-errors --query 'properties.outputs' -o json
  }
  'Secreto' {
    # Secreto nuevo (distinto del local). No se imprime: queda en el portapapeles para pegarlo en el Service Hook.
    $bytes = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    $secreto = [Convert]::ToBase64String($bytes).Replace('+', '-').Replace('/', '_').TrimEnd('=')
    $tmp = New-TemporaryFile
    try {
      [IO.File]::WriteAllText($tmp, $secreto)
      az keyvault secret set --vault-name $nombres.kv -n HOOK-SECRET -f $tmp --only-show-errors --query id -o tsv | Out-Null
    } finally { Remove-Item $tmp -Force }
    Set-Clipboard -Value $secreto
    Write-Host 'HOOK-SECRET guardado en Key Vault y copiado al portapapeles (pégalo en la cabecera x-hook-secret del Service Hook).'
  }
  'Imagenes' {
    & (Join-Path $PSScriptRoot 'preparar-imagenes.ps1') -Acr $nombres.acr -Tag $Tag
    $w = "$($nombres.acr).azurecr.io/agente-worker:$Tag"; $e = "$($nombres.acr).azurecr.io/agente-e2e:$Tag"
    az deployment group create -g $Grupo -n "f7-img-$Tag" -f $bicep -p (Parametros $w $e) --only-show-errors --query 'properties.provisioningState' -o tsv
  }
  'Funcion' {
    Push-Location $agente
    try {
      npm.cmd run build; if ($LASTEXITCODE -ne 0) { throw 'npm run build falló' }
      func.cmd azure functionapp publish $nombres.func --javascript
    } finally { Pop-Location }
    $hostFn = az functionapp show -g $Grupo -n $nombres.func --query defaultHostName -o tsv
    Write-Host "URL para el Service Hook: https://$hostFn/api/devops-evento"
  }
}

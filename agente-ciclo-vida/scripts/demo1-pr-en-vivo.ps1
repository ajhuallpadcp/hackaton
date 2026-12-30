<#
  Demo 1 en vivo · crea un PR [DEMO] en Hackathon-Back-PV hacia desarrollo para que el agente lo revise.

  Cambio trivial: un archivo NUEVO docs/demo-en-vivo/demo-<fecha>.md (texto, fin de línea LF).
  No toca el README ni ningún archivo existente, así que no hay cambios de fin de línea.

  Uso:
    .\scripts\demo1-pr-en-vivo.ps1 -Paso Preparar   # la noche anterior: rama + commit + push (sin PR: no dispara al agente)
    .\scripts\demo1-pr-en-vivo.ps1 -Paso Crear      # en vivo: crea el PR (etiqueta hackathon-ia, vinculado al PBI 13963)
  Solo repo Hackathon-Back-PV. Nunca completa el PR. Usa tu az login (sin secretos).
#>
param([Parameter(Mandatory)][ValidateSet('Preparar', 'Crear')][string]$Paso)
$ErrorActionPreference = 'Stop'
$repoDir = 'D:\Hackaton\Hackathon-Back-PV'
$repoId = 'ee721347-651b-4afc-85b5-a5565b8f12c2'
$api = 'https://dev.azure.com/dcpperu/4e801189-a75c-427f-b4dd-5d200fe2ac80/_apis/git/repositories/' + $repoId
$web = 'https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP/_git/Hackathon-Back-PV'
$marca = Join-Path $PSScriptRoot '.demo1-rama.txt'   # recuerda la rama preparada

if ($Paso -eq 'Preparar') {
  $sello = Get-Date -Format 'yyyyMMdd-HHmm'
  $rama = "demo/en-vivo-$sello"
  $wt = "D:\Hackaton\_wt-demo1-$sello"
  git -C $repoDir fetch origin desarrollo --quiet
  git -C $repoDir worktree add -b $rama $wt origin/desarrollo --quiet
  try {
    $dir = Join-Path $wt 'docs\demo-en-vivo'; New-Item -ItemType Directory -Force $dir | Out-Null
    $txt = "# Demo en vivo ($sello)`n`nNota de la demostración de la Hackathon IA (proyecto de demo, datos ficticios).`nNo cambia código ni comportamiento: solo sirve para que el agente de trazabilidad revise un PR nuevo.`n"
    [IO.File]::WriteAllText((Join-Path $dir "demo-$sello.md"), $txt, (New-Object Text.UTF8Encoding $false))
    git -C $wt add "docs/demo-en-vivo/demo-$sello.md"
    git -C $wt commit --quiet -m "[DEMO] Demo en vivo: nota de la demostración (sin cambios de código)"
    git -C $wt push --quiet -u origin $rama
  } finally { git -C $repoDir worktree remove --force $wt }
  Set-Content $marca $rama -Encoding ascii
  Write-Host "Rama lista y subida: $rama (todavía sin PR). En vivo: .\scripts\demo1-pr-en-vivo.ps1 -Paso Crear"
  exit 0
}

# --- Crear el PR (en vivo) ---
if (-not (Test-Path $marca)) { throw 'No hay rama preparada: corre antes -Paso Preparar.' }
$rama = (Get-Content $marca -Raw).Trim()
$tok = az account get-access-token --resource 499b84ac-1321-427f-aa17-267ca6975798 --query accessToken -o tsv
if (-not $tok) { throw 'Sin sesión de Azure: ejecuta az login.' }
$h = @{ Authorization = "Bearer $tok" }
$cuerpo = @{
  sourceRefName = "refs/heads/$rama"
  targetRefName = 'refs/heads/desarrollo'
  title         = "[DEMO] Demo en vivo: revisión automática de un PR nuevo ($((Get-Date).ToString('HH:mm')))"
  description   = "PR de la demostración en vivo (Hackathon IA). Solo agrega una nota en docs/demo-en-vivo; no cambia código.`n`nDatos ficticios, proyecto de demo (hackathon-ia). El agente solo comenta: una persona decide. **No se completará.**"
  workItemRefs  = @(@{ id = '13963' })
  labels        = @(@{ name = 'hackathon-ia' })
} | ConvertTo-Json -Depth 4
$pr = Invoke-RestMethod -Method Post -Headers $h -ContentType 'application/json; charset=utf-8' -Uri "$api/pullrequests?api-version=7.1" -Body ([Text.Encoding]::UTF8.GetBytes($cuerpo))
Remove-Variable tok, h
$url = "$web/pullrequest/$($pr.pullRequestId)"
Write-Host "PR $($pr.pullRequestId) creado: $url"
Write-Host "En App Insights busca: $($pr.pullRequestId)"
Start-Process $url
Remove-Item $marca

<#
  Arma la carpeta de contexto para la skill revision-pr a partir de un PR (solo lectura, sin PAT: sesion de Azure CLI).
  Ejemplo: .\preparar-contexto-pr.ps1 -Repo Hackathon-Back-PV -PrId 11314 -Salida $env:TEMP\ctx-11314
#>
param(
  [Parameter(Mandatory)][string]$Repo,
  [Parameter(Mandatory)][int]$PrId,
  [Parameter(Mandatory)][string]$Salida,
  [string]$Proyecto = 'DCP - Punto de Venta Comercial ERPSCOP',
  [string]$Organizacion = 'dcpperu',
  [string]$Recursos = 'D:\Hackaton\recursos',
  [int]$MaxArchivos = 40,
  [int]$MaxBytesArchivo = 60000
)
$ErrorActionPreference = 'Stop'
$h = @{ Authorization = 'Bearer ' + (az account get-access-token --resource 499b84ac-1321-427f-aa17-267ca6975798 --query accessToken -o tsv) }
$p = [uri]::EscapeDataString($Proyecto)
$base = "https://dev.azure.com/$Organizacion/$p/_apis/git/repositories/$Repo"
function Get-Az($u) { Invoke-RestMethod $u -Headers $h }

New-Item -ItemType Directory -Force "$Salida\cambios", "$Salida\_base" | Out-Null
$pr = Get-Az "$base/pullrequests/${PrId}?api-version=7.1"
$origen = $pr.lastMergeSourceCommit.commitId
$destino = $pr.lastMergeTargetCommit.commitId
$commits = (Get-Az "$base/pullrequests/$PrId/commits?api-version=7.1").value
$its = (Get-Az "$base/pullrequests/$PrId/iterations?api-version=7.1").value
$cambios = (Get-Az "$base/pullrequests/$PrId/iterations/$($its[-1].id)/changes?api-version=7.1").changeEntries |
  Where-Object { $_.item.path -and $_.item.isFolder -ne $true }
$wis = (Get-Az "$base/pullrequests/$PrId/workitems?api-version=7.1").value

function Get-Archivo($ruta, $commit) {
  $u = "$base/items?path=$([uri]::EscapeDataString($ruta))&versionDescriptor.version=$commit&versionDescriptor.versionType=commit&includeContent=true&api-version=7.1"
  # Se decodifica como UTF-8 a mano: PowerShell 5.1 asume ISO-8859-1 si la respuesta no trae charset (tildes rotas).
  try {
    $r = Invoke-WebRequest $u -Headers $h -UseBasicParsing
    [Text.Encoding]::UTF8.GetString($r.RawContentStream.ToArray()).TrimStart([char]0xFEFF)
  } catch { $null }
}

$lista = @(); $omitidos = @()
foreach ($c in ($cambios | Select-Object -First $MaxArchivos)) {
  $ruta = $c.item.path; $tipo = "$($c.changeType)"
  $lista += @{ ruta = $ruta; cambio = $tipo }
  $dest = Join-Path "$Salida\cambios" ($ruta.TrimStart('/') -replace '/', '\')
  $destBase = Join-Path "$Salida\_base" ($ruta.TrimStart('/') -replace '/', '\')
  New-Item -ItemType Directory -Force (Split-Path $dest), (Split-Path $destBase) | Out-Null
  $nuevo = if ($tipo -notmatch 'delete') { Get-Archivo $ruta $origen } else { $null }
  $viejo = if ($tipo -notmatch 'add') { Get-Archivo $ruta $destino } else { $null }
  if ($nuevo -and $nuevo.Length -gt $MaxBytesArchivo) { $omitidos += "$ruta (mas de $MaxBytesArchivo bytes)"; $nuevo = $nuevo.Substring(0, $MaxBytesArchivo) }
  if ($null -ne $nuevo) { [IO.File]::WriteAllText($dest, $nuevo, (New-Object Text.UTF8Encoding $false)) }
  if ($null -ne $viejo) { [IO.File]::WriteAllText($destBase, $viejo, (New-Object Text.UTF8Encoding $false)) }
}
if ($cambios.Count -gt $MaxArchivos) { $omitidos += "$($cambios.Count - $MaxArchivos) archivos mas no incluidos" }

# diff unificado con git (sin repo): base vs cambios
Push-Location $Salida
$ErrorActionPreference = 'Continue'   # git escribe avisos de CRLF por stderr
git -c core.autocrlf=false -c core.safecrlf=false diff --no-index --no-color -U3 _base cambios 2>$null | Out-File diff.patch -Encoding utf8
$ErrorActionPreference = 'Stop'
Pop-Location
Remove-Item "$Salida\_base" -Recurse -Force

# PBI vinculado
$pbi = ''
foreach ($w in $wis) {
  $item = Invoke-RestMethod "https://dev.azure.com/$Organizacion/$p/_apis/wit/workitems/$($w.id)?api-version=7.1" -Headers $h
  $f = $item.fields
  $pbi += "# $($f.'System.WorkItemType') $($w.id) - $($f.'System.Title')`n`n$($f.'System.Description')`n`n## Criterios de aceptacion`n$($f.'Microsoft.VSTS.Common.AcceptanceCriteria')`n`n---`n"
}
if ($pbi) { [IO.File]::WriteAllText("$Salida\pbi.md", $pbi, (New-Object Text.UTF8Encoding $false)) }

@{
  pullRequestId = $PrId; repositorio = $Repo; titulo = $pr.title; descripcion = $pr.description
  ramaOrigen = $pr.sourceRefName; ramaDestino = $pr.targetRefName; esBorrador = $pr.isDraft
  commitOrigen = $origen; commitDestino = $destino
  commits = @($commits | ForEach-Object { @{ id = $_.commitId.Substring(0, 7); mensaje = $_.comment } })
  archivos = $lista; omitidos = $omitidos
  workItems = @($wis | ForEach-Object { @{ id = $_.id; titulo = $_.title } })
} | ConvertTo-Json -Depth 6 | Out-File "$Salida\pr.json" -Encoding utf8

Copy-Item "$Recursos\02-ers-*.md" "$Salida\ers.md"
Copy-Item "$Recursos\03-diseno-*.md" "$Salida\diseno.md"
Copy-Item "$Recursos\04-casos-*.md" "$Salida\casos.md"
Copy-Item (Join-Path (Split-Path $Recursos) 'AGENTS.md') "$Salida\AGENTS.md"
Write-Host "Contexto listo en $Salida  (archivos: $($lista.Count), diff: $((Get-Item "$Salida\diff.patch").Length) bytes, PBI: $([bool]$pbi))"

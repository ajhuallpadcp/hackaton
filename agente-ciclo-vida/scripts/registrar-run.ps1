<#
  Registra un Test Run en Azure DevOps con los resultados de una suite (sin PAT: usa la sesion de Azure CLI).
  Requisito: `az login` hecho. Recurso de Azure DevOps: 499b84ac-1321-427f-aa17-267ca6975798.

  Ejemplo (F4 y registro manual):
    .\registrar-run.ps1 -PlanId 13975 -SuiteId 13977 -Nombre '[DEMO] Ejecucion RF-VTA-12' `
      -Resultados @{ 13967='Passed'; 13968='Passed'; 13974='Failed' } -Bugs @{ 13974=13978 } `
      -Comentarios @{ 13974='Reproduce el Bug 13978' }

  -Resultados: id del Test Case -> Passed | Failed | Blocked | NotApplicable
  -Bugs:       id del Test Case -> id del Bug a asociar (solo tiene sentido en Failed)
  -Adjuntos:   id del Test Case -> ruta(s) de captura separadas por '|' (se adjuntan a su resultado)
  -DryRun:     muestra las llamadas sin escribir nada.
#>
param(
  [Parameter(Mandatory)][int]$PlanId,
  [Parameter(Mandatory)][int]$SuiteId,
  [Parameter(Mandatory)][string]$Nombre,
  [Parameter(Mandatory)][hashtable]$Resultados,
  [hashtable]$Bugs = @{},
  [hashtable]$Comentarios = @{},
  [hashtable]$Adjuntos = @{},
  [string]$Organizacion = 'dcpperu',
  [string]$Proyecto = 'DCP - Punto de Venta Comercial ERPSCOP',
  [switch]$DryRun
)
$ErrorActionPreference = 'Stop'
$recurso = '499b84ac-1321-427f-aa17-267ca6975798'
$base = "https://dev.azure.com/$Organizacion/$([uri]::EscapeDataString($Proyecto))/_apis"
$tmp = Join-Path $env:TEMP ("run-" + [guid]::NewGuid().ToString('N') + '.json')

function Invoke-Az([string]$Metodo, [string]$Url, $Cuerpo) {
  $args = @('rest', '--method', $Metodo, '--url', $Url, '--resource', $recurso, '--only-show-errors')
  if ($null -ne $Cuerpo) {
    [IO.File]::WriteAllText($tmp, ($Cuerpo | ConvertTo-Json -Depth 8 -Compress), (New-Object Text.UTF8Encoding $false))
    $args += @('--headers', 'Content-Type=application/json', '--body', "@$tmp")
  }
  $salida = & az @args
  if ($LASTEXITCODE -ne 0) { throw "az rest fallo: $Metodo $Url" }
  if ($salida) { return ($salida -join "`n") | ConvertFrom-Json }
}

try {
  # 1. Puntos de la suite: caso -> punto
  $pts = (Invoke-Az GET "$base/testplan/Plans/$PlanId/Suites/$SuiteId/TestPoint?api-version=7.1" $null).value
  $mapa = @{}; foreach ($p in $pts) { $mapa[[int]$p.testCaseReference.id] = [int]$p.id }
  $faltan = $Resultados.Keys | Where-Object { -not $mapa.ContainsKey([int]$_) }
  if ($faltan) { throw "Casos que no estan en la suite ${SuiteId}: $($faltan -join ', ')" }
  $puntos = @($Resultados.Keys | ForEach-Object { $mapa[[int]$_] })

  if ($DryRun) {
    Write-Host "DRY-RUN. POST $base/test/runs  puntos=$($puntos -join ',')"
    $Resultados.GetEnumerator() | Sort-Object Name | ForEach-Object { Write-Host ("  caso {0} -> {1}" -f $_.Name, $_.Value) }
    return
  }

  # 2. Crear el run
  $run = Invoke-Az POST "$base/test/runs?api-version=7.1" @{ name = $Nombre; plan = @{ id = $PlanId }; pointIds = $puntos; automated = $false }
  Write-Host "Run creado: $($run.id)"

  # 3. Resultados creados por el run
  $res = (Invoke-Az GET "$base/test/runs/$($run.id)/results?api-version=7.1" $null).value
  $porPunto = @{}; foreach ($r in $res) { $porPunto[[int]$r.testPoint.id] = $r }

  # 4. Marcar resultados
  $parche = @()
  foreach ($caso in $Resultados.Keys) {
    $r = $porPunto[$mapa[[int]$caso]]
    $item = @{ id = $r.id; outcome = $Resultados[$caso]; state = 'Completed' }
    if ($Comentarios.ContainsKey($caso)) { $item.comment = $Comentarios[$caso] }
    if ($Bugs.ContainsKey($caso)) { $item.associatedBugs = @(@{ id = [int]$Bugs[$caso] }) }
    $parche += $item
  }
  Invoke-Az PATCH "$base/test/runs/$($run.id)/results?api-version=7.1" $parche | Out-Null

  # 4b. Capturas como adjuntos de cada resultado
  foreach ($caso in $Adjuntos.Keys) {
    $r = $porPunto[$mapa[[int]$caso]]
    foreach ($ruta in ($Adjuntos[$caso] -split '\|' | Where-Object { $_ -and (Test-Path $_) })) {
      $b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($ruta))
      Invoke-Az POST "$base/test/Runs/$($run.id)/Results/$($r.id)/attachments?api-version=7.1-preview.1" `
        @{ stream = $b64; fileName = [IO.Path]::GetFileName($ruta); comment = 'Evidencia automatica'; attachmentType = 'GeneralAttachment' } | Out-Null
    }
  }

  # 5. Cerrar el run
  Invoke-Az PATCH "$base/test/runs/$($run.id)?api-version=7.1" @{ state = 'Completed' } | Out-Null

  # 6. Verificar leyendo la suite
  $final = (Invoke-Az GET "$base/testplan/Plans/$PlanId/Suites/$SuiteId/TestPoint?api-version=7.1" $null).value
  $final | ForEach-Object { "{0} | caso {1} | {2}" -f $_.id, $_.testCaseReference.id, $_.results.outcome }
  Write-Host "Run $($run.id): https://dev.azure.com/$Organizacion/$([uri]::EscapeDataString($Proyecto))/_testManagement/runs?runId=$($run.id)"
}
finally { Remove-Item $tmp -ErrorAction SilentlyContinue }

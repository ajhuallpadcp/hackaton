using './main.bicep'

// Valores de la hackathon (para `az deployment group what-if -p infra/main.bicepparam`).
// infra/desplegar.ps1 pasa los mismos parámetros por línea de comandos. Sin secretos aquí.
param location = 'eastus2'
param sufijo = 'dcp26'                          // cambiar si el nombre global ya existe
param correoAlertas = '<correo-de-alexander>'   // se completa al desplegar (no se guarda en el repo)
param presupuestoUsd = 50
param presupuestoInicio = '2027-01-01'
param dryRun = 'true'                           // "false" solo tras probar con un PR [DEMO]

// Modelo: Claude desplegado en Microsoft Foundry (nombre del recurso y del despliegue de Sonnet)
param foundryRecurso = ''
param foundryModeloSonnet = ''
param idUsuarioDespliegue = ''                  // object id de quien despliega (Key Vault Secrets Officer)

// Plan mínimo: Function + jobs de revisión y matriz (+ E2E). Opcionales apagados.
param crearJobE2e = true
param crearDashboard = false
param crearFoundry = false

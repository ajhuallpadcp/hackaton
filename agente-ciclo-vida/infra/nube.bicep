// =====================================================================
// Trazabilidad Viva · F11 · Agente 100 % en Azure
// Se suma a infra/hibrido.bicep SIN modificarlo: los recursos existentes (identidad, Storage, Key Vault,
// Log Analytics, App Insights) se referencian con `existing` y aquí solo se CREAN recursos nuevos.
//   Etapa 1 (crearWorker=false): Azure OpenAI hktraz-aoai-<sufijo> + despliegue Global Standard + roles.
//   Etapa 2 (crearWorker=true):  ACR Basic + entorno de Container Apps + 3 jobs por cola + 1 job programado (Calidad).
// Reglas: solo rg-hackathon-trazabilidad, prefijo hktraz, modo Incremental, roles con alcance a recursos del grupo,
// sin claves (identidad administrada) y sin secretos en este archivo (ADO-PAT se lee de Key Vault en tiempo de ejecución).
//   az deployment group what-if -g rg-hackathon-trazabilidad --mode Incremental -f infra/nube.bicep -p idUsuario=<objectId>
// =====================================================================
targetScope = 'resourceGroup'

param location string = resourceGroup().location
@minLength(3)
@maxLength(8)
param sufijo string = 'dcp26'

@description('Object id de quien compara modos desde su PC (az login): recibe "Cognitive Services OpenAI User" solo sobre el recurso nuevo.')
param idUsuario string

@description('Etapa 1: Azure OpenAI. En la etapa 2 va en false para no volver a declarar lo ya creado (0 Modify).')
param crearIa bool = true

@description('Etapa 2: ACR, entorno de Container Apps y jobs.')
param crearWorker bool = false

@description('Etapa 2b: crear los jobs (requiere el ACR, el entorno y las imágenes ya creados; usar con crearWorker=false).')
param crearJobs bool = false

param modeloNombre string = 'gpt-5.5'
param modeloVersion string = '2026-04-24'
param despliegueNombre string = 'gpt-5-5'
@description('Miles de tokens por minuto (Global Standard). Cuota baja a propósito.')
param capacidadKTpm int = 100

param imagenWorker string = ''
param imagenE2e string = ''
@allowed([ 'true', 'false' ])
param dryRun string = 'true'
@description('F12: URL del dashboard [DEMO] Calidad de Azure DevOps (se enlaza desde la página de la Wiki).')
param dashboardDevopsUrl string = ''

var p = 'hktraz'

// ---- Recursos existentes (solo lectura: no se modifican) ----
resource identidad 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' existing = { name: '${p}-id' }
resource storage 'Microsoft.Storage/storageAccounts@2023-05-01' existing = { name: '${p}st${sufijo}' }
resource kv 'Microsoft.KeyVault/vaults@2023-07-01' existing = { name: '${p}-kv-${sufijo}' }
resource logs 'Microsoft.OperationalInsights/workspaces@2023-09-01' existing = { name: '${p}-log' }
resource appInsights 'Microsoft.Insights/components@2020-02-02' existing = { name: '${p}-appi' }

@description('Mismas etiquetas que infra/hibrido.bicep.')
param responsable string
var tags = { proyecto: 'hackathon-trazabilidad', responsable: responsable, equipo: 'Alexander-Andrea-Frank', 'borrar-despues': '2027-01-15' }
var rolOpenAiUser = '5e0bd9bd-7b93-4f28-af87-19fc36ad61bd' // Cognitive Services OpenAI User
var aoaiNombre = '${p}-aoai-${sufijo}'
var aoaiEndpoint = 'https://${aoaiNombre}.openai.azure.com'
var rolAcrPull = '7f951dda-4ed3-4680-a7ca-43fe172d538d'

// =====================================================================
// Etapa 1 · Azure OpenAI (sin claves: disableLocalAuth)
// =====================================================================
resource aoai 'Microsoft.CognitiveServices/accounts@2024-10-01' = if (crearIa) {
  name: aoaiNombre
  location: location
  tags: tags
  kind: 'OpenAI'
  sku: { name: 'S0' }
  properties: {
    customSubDomainName: aoaiNombre
    publicNetworkAccess: 'Enabled'
    disableLocalAuth: true
  }
}

resource despliegue 'Microsoft.CognitiveServices/accounts/deployments@2024-10-01' = if (crearIa) {
  parent: aoai
  name: despliegueNombre
  sku: { name: 'GlobalStandard', capacity: capacidadKTpm } // pago por uso; NUNCA Provisioned/PTU
  properties: {
    model: { format: 'OpenAI', name: modeloNombre, version: modeloVersion }
    versionUpgradeOption: 'NoAutoUpgrade'
    raiPolicyName: 'Microsoft.DefaultV2'
  }
}

resource raAoaiId 'Microsoft.Authorization/roleAssignments@2022-04-01' = if (crearIa) {
  scope: aoai!
  name: guid(aoai.id, identidad.id, rolOpenAiUser) // mismo nombre que en hktraz-nube-1
  properties: { roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', rolOpenAiUser), principalId: identidad.properties.principalId, principalType: 'ServicePrincipal' }
}
resource raAoaiUsr 'Microsoft.Authorization/roleAssignments@2022-04-01' = if (crearIa) {
  scope: aoai!
  name: guid(aoai.id, idUsuario, rolOpenAiUser)
  properties: { roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', rolOpenAiUser), principalId: idUsuario, principalType: 'User' }
}

// =====================================================================
// Etapa 2 · Worker en la nube (Container Apps Jobs)
// =====================================================================
var acrNombre = '${p}acr${sufijo}'
// Etapa 2b (crearJobs): el ACR y el entorno ya existen; se referencian sin redeclararlos (el what-if queda en 0 Modify).
resource entornoExistente 'Microsoft.App/managedEnvironments@2024-03-01' existing = { name: '${p}-cae' }

resource acr 'Microsoft.ContainerRegistry/registries@2023-07-01' = if (crearWorker) {
  name: acrNombre
  location: location
  tags: tags
  sku: { name: 'Basic' }
  properties: { adminUserEnabled: false }
}

resource raAcr 'Microsoft.Authorization/roleAssignments@2022-04-01' = if (crearWorker) {
  scope: acr
  name: guid(resourceGroup().id, '${p}acr${sufijo}', identidad.id, rolAcrPull)
  properties: { roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', rolAcrPull), principalId: identidad.properties.principalId, principalType: 'ServicePrincipal' }
}

resource entorno 'Microsoft.App/managedEnvironments@2024-03-01' = if (crearWorker) {
  name: '${p}-cae'
  location: location
  tags: tags
  properties: {
    appLogsConfiguration: {
      destination: 'log-analytics'
      logAnalyticsConfiguration: { customerId: logs.properties.customerId, sharedKey: logs.listKeys().primarySharedKey }
    }
    workloadProfiles: [ { name: 'Consumption', workloadProfileType: 'Consumption' } ]
  }
}

var envComun = [
  { name: 'MODO_TRABAJO', value: 'worker' }
  { name: 'MODO_IA', value: 'azure-openai' }
  { name: 'STORAGE_ACCOUNT', value: storage.name }
  { name: 'AZURE_CLIENT_ID', value: identidad.properties.clientId }
  { name: 'APPLICATIONINSIGHTS_CONNECTION_STRING', value: appInsights.properties.ConnectionString }
  { name: 'AZURE_OPENAI_ENDPOINT', value: aoaiEndpoint }
  { name: 'AZURE_OPENAI_DEPLOYMENT', value: despliegueNombre }
  { name: 'PRESUPUESTO_USD', value: '1' }
  { name: 'TIMEOUT_MINUTOS', value: '5' }
  { name: 'DRY_RUN', value: dryRun }
  { name: 'DASHBOARD_DEVOPS_URL', value: dashboardDevopsUrl } // F12: enlace al dashboard en la página de la Wiki
  { name: 'ADO_PAT', secretRef: 'ado-pat' } // secreto de Key Vault, resuelto por Container Apps con la identidad
]
// El valor de ADO-PAT nunca pasa por este archivo ni por el despliegue: solo su URL en Key Vault.
var secretos = [ { name: 'ado-pat', keyVaultUrl: '${kv.properties.vaultUri}secrets/ADO-PAT', identity: identidad.id } ]

var trabajos = [
  { nombre: '${p}-job-revision', cola: 'revisiones', imagen: imagenWorker, cpu: '0.5', memoria: '1Gi', timeout: 900 }
  { nombre: '${p}-job-matriz', cola: 'matrices', imagen: imagenWorker, cpu: '0.5', memoria: '1Gi', timeout: 900 }
  { nombre: '${p}-job-e2e', cola: 'pruebas', imagen: imagenE2e, cpu: '2.0', memoria: '4Gi', timeout: 1800 }
]

resource jobsCola 'Microsoft.App/jobs@2025-01-01' = [for j in trabajos: if (crearJobs) {
  name: j.nombre
  location: location
  tags: tags
  identity: { type: 'UserAssigned', userAssignedIdentities: { '${identidad.id}': {} } }
  properties: {
    environmentId: entornoExistente.id
    workloadProfileName: 'Consumption'
    configuration: {
      triggerType: 'Event'
      replicaTimeout: j.timeout
      replicaRetryLimit: 0 // sin reintentos automáticos (costo de IA)
      registries: [ { server: '${acrNombre}.azurecr.io', identity: identidad.id } ]
      secrets: secretos
      eventTriggerConfig: {
        parallelism: 1
        replicaCompletionCount: 1
        scale: {
          minExecutions: 0
          maxExecutions: 1 // un mensaje a la vez
          pollingInterval: 30
          rules: [ { name: 'cola-${j.cola}', type: 'azure-queue', metadata: { accountName: storage.name, queueName: j.cola, queueLength: '1' }, identity: identidad.id } ]
        }
      }
    }
    template: {
      containers: [ { name: 'worker', image: j.imagen, resources: { cpu: json(j.cpu), memory: j.memoria }, env: concat(envComun, [ { name: 'COLA', value: j.cola } ]) } ]
    }
  }
}]

resource jobCalidad 'Microsoft.App/jobs@2025-01-01' = if (crearJobs) {
  name: '${p}-job-calidad'
  location: location
  tags: tags
  identity: { type: 'UserAssigned', userAssignedIdentities: { '${identidad.id}': {} } }
  properties: {
    environmentId: entornoExistente.id
    workloadProfileName: 'Consumption'
    configuration: {
      triggerType: 'Schedule'
      replicaTimeout: 900
      replicaRetryLimit: 0
      registries: [ { server: '${acrNombre}.azurecr.io', identity: identidad.id } ]
      secrets: secretos
      scheduleTriggerConfig: { cronExpression: '0 12 * * *', parallelism: 1, replicaCompletionCount: 1 } // 12:00 UTC, como calidad-diaria
    }
    template: {
      containers: [ { name: 'worker', image: imagenWorker, resources: { cpu: json('0.5'), memory: '1Gi' }, env: concat(envComun, [ { name: 'COLA', value: 'calidad' } ]) } ]
    }
  }
}

// Barrido de respaldo de los Service Hooks (mismo código que el timer barrido-pr del PC): cada 5 min encola los
// commits recientes de PR activos Hackathon-* que no tienen revisión/matriz. Deduplica con la misma clave que la Function.
resource jobBarrido 'Microsoft.App/jobs@2025-01-01' = if (crearJobs) {
  name: '${p}-job-barrido'
  location: location
  tags: tags
  identity: { type: 'UserAssigned', userAssignedIdentities: { '${identidad.id}': {} } }
  properties: {
    environmentId: entornoExistente.id
    workloadProfileName: 'Consumption'
    configuration: {
      triggerType: 'Schedule'
      replicaTimeout: 240
      replicaRetryLimit: 0
      registries: [ { server: '${acrNombre}.azurecr.io', identity: identidad.id } ]
      secrets: secretos
      scheduleTriggerConfig: { cronExpression: '*/5 * * * *', parallelism: 1, replicaCompletionCount: 1 }
    }
    template: {
      containers: [ { name: 'worker', image: imagenWorker, resources: { cpu: json('0.25'), memory: '0.5Gi' }, env: concat(envComun, [ { name: 'COLA', value: 'barrido' } ]) } ]
    }
  }
}

output aoaiEndpoint string = aoaiEndpoint
output aoaiDespliegue string = despliegueNombre
output acrLoginServer string = crearWorker ? acr!.properties.loginServer : ''

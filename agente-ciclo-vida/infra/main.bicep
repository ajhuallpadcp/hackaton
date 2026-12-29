// =====================================================================
// Trazabilidad Viva · F7 · Infraestructura del agente (Bicep)
// Grupo de recursos: rg-hackathon-trazabilidad
// Suscripción:       SUSCRIPCIÓN PRUEBAS HACKATON (823e3949-…)
//
// NO DESPLEGAR sin el OK de Alexander (PIM activo). Validación local:
//   az bicep build -f infra/main.bicep
//   az deployment group what-if -g rg-hackathon-trazabilidad -f infra/main.bicep -p infra/main.bicepparam
//
// Sin secretos en este archivo: HOOK_SECRET y la credencial del modelo se cargan
// después en Key Vault (paso 4 de recursos/F7-despliegue.md).
// =====================================================================

targetScope = 'resourceGroup'

@description('Región. East US 2 por disponibilidad de Flex Consumption, Container Apps y modelos.')
param location string = resourceGroup().location

@description('Sufijo corto y único para nombres globales (storage, ACR, Key Vault).')
@minLength(3)
@maxLength(8)
param sufijo string

@description('Correo que recibe las alertas del presupuesto.')
param correoAlertas string

@description('Presupuesto mensual del grupo de recursos (USD).')
param presupuestoUsd int = 50

@description('Primer día del mes en que empieza el presupuesto (yyyy-MM-01).')
param presupuestoInicio string

@description('Imagen de los jobs de IA (revisión y matriz). La primera vez, una imagen de ejemplo; luego la de ACR.')
param imagenWorker string = 'mcr.microsoft.com/k8se/quickstart-jobs:latest'

@description('Imagen del job E2E (Playwright). La primera vez, una imagen de ejemplo; luego la de ACR.')
param imagenE2e string = 'mcr.microsoft.com/k8se/quickstart-jobs:latest'

@description('"true" = el agente no escribe en Azure DevOps (guarda el comentario en Blob). Pasar a "false" solo tras probar.')
@allowed([ 'true', 'false' ])
param dryRun string = 'true'

@description('Nombre del recurso de Microsoft Foundry donde está desplegado Claude (si no se crea con este Bicep).')
param foundryRecurso string = ''

@description('Nombre del despliegue de Claude Sonnet en Foundry (ANTHROPIC_DEFAULT_SONNET_MODEL).')
param foundryModeloSonnet string = ''

@description('Object id de quien despliega: recibe "Key Vault Secrets Officer" para cargar HOOK-SECRET. Vacío = no se asigna.')
param idUsuarioDespliegue string = ''

// ---- Opcionales (ver resumen del plan mínimo) ----
@description('Job de Playwright en certificación (2 vCPU / 4 GiB). Opcional: se puede seguir corriendo en local.')
param crearJobE2e bool = true

@description('Static Web App (Free) para el dashboard. Opcional: el dashboard también se puede servir desde un blob.')
param crearDashboard bool = false

@description('Cuenta de Microsoft Foundry (AI Services). El despliegue del modelo de Claude se hace después desde el catálogo de Foundry.')
param crearFoundry bool = false

var tags = {
  proyecto: 'hackathon-ia'
  demo: 'true'
  fase: 'F7'
}
var nombreBase = 'hack-trazabilidad'
var colas = [
  'revisiones'
  'pruebas'
  'matrices'
]

// ---------------------------------------------------------------------
// Identidad única (Function + jobs) — mínimo privilegio
// ---------------------------------------------------------------------
resource identidad 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: 'id-${nombreBase}'
  location: location
  tags: tags
}

// ---------------------------------------------------------------------
// Observabilidad
// ---------------------------------------------------------------------
resource logs 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: 'log-${nombreBase}'
  location: location
  tags: tags
  properties: {
    sku: { name: 'PerGB2018' }
    retentionInDays: 30
    workspaceCapping: { dailyQuotaGb: 1 } // límite diario de ingesta (control de costo)
  }
}

resource appInsights 'Microsoft.Insights/components@2020-02-02' = {
  name: 'appi-${nombreBase}'
  location: location
  kind: 'web'
  tags: tags
  properties: {
    Application_Type: 'web'
    WorkspaceResourceId: logs.id
    DisableLocalAuth: false
  }
}

// ---------------------------------------------------------------------
// Storage: colas (reemplaza Azurite) + blobs de estado y del paquete de la Function
// ---------------------------------------------------------------------
resource storage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: 'sthacktrazab${sufijo}'
  location: location
  tags: tags
  sku: { name: 'Standard_LRS' }
  kind: 'StorageV2'
  properties: {
    minimumTlsVersion: 'TLS1_2'
    allowBlobPublicAccess: false
    allowSharedKeyAccess: false // solo identidad administrada
    supportsHttpsTrafficOnly: true
  }
}

resource colaServicio 'Microsoft.Storage/storageAccounts/queueServices@2023-05-01' = {
  parent: storage
  name: 'default'
}

resource colasRes 'Microsoft.Storage/storageAccounts/queueServices/queues@2023-05-01' = [for c in colas: {
  parent: colaServicio
  name: c
}]

resource blobServicio 'Microsoft.Storage/storageAccounts/blobServices@2023-05-01' = {
  parent: storage
  name: 'default'
}

resource contEstado 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01' = {
  parent: blobServicio
  name: 'estado'
}

resource contPaquete 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01' = {
  parent: blobServicio
  name: 'paquete-funcion'
}

// ---------------------------------------------------------------------
// Key Vault (RBAC). Los secretos se cargan a mano después, nunca aquí.
// ---------------------------------------------------------------------
resource kv 'Microsoft.KeyVault/vaults@2023-07-01' = {
  name: 'kv-hack-trazab-${sufijo}'
  location: location
  tags: tags
  properties: {
    tenantId: subscription().tenantId
    sku: { family: 'A', name: 'standard' }
    enableRbacAuthorization: true
    enableSoftDelete: true
    softDeleteRetentionInDays: 7
    publicNetworkAccess: 'Enabled'
  }
}

// ---------------------------------------------------------------------
// Container Registry (imágenes de los jobs)
// ---------------------------------------------------------------------
resource acr 'Microsoft.ContainerRegistry/registries@2023-07-01' = {
  name: 'crhacktrazab${sufijo}'
  location: location
  tags: tags
  sku: { name: 'Basic' }
  properties: { adminUserEnabled: false }
}

// ---------------------------------------------------------------------
// Roles de la identidad (alcance: solo cada recurso)
// ---------------------------------------------------------------------
var rol = {
  queueContributor: '974c5e8b-45b9-4653-ba55-5f855dd0fb88' // Storage Queue Data Contributor
  blobContributor: 'ba92f5b4-2d11-453d-a403-e96b0029c9fe' // Storage Blob Data Contributor
  blobOwner: 'b7e6dc6d-f1e8-4753-8033-0f276bb0955b' // Storage Blob Data Owner (paquete Flex + host)
  kvSecretsUser: '4633458b-17de-408a-b874-0445c86b69e6' // Key Vault Secrets User
  acrPull: '7f951dda-4ed3-4680-a7ca-43fe172d538d' // AcrPull
  monitoringPublisher: '3913510d-42f4-4e42-8a64-420c390055eb' // Monitoring Metrics Publisher
}

resource raCola 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: storage
  name: guid(storage.id, identidad.id, rol.queueContributor)
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', rol.queueContributor)
    principalId: identidad.properties.principalId
    principalType: 'ServicePrincipal'
  }
}

resource raBlob 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: storage
  name: guid(storage.id, identidad.id, rol.blobOwner)
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', rol.blobOwner)
    principalId: identidad.properties.principalId
    principalType: 'ServicePrincipal'
  }
}

resource raKv 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: kv
  name: guid(kv.id, identidad.id, rol.kvSecretsUser)
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', rol.kvSecretsUser)
    principalId: identidad.properties.principalId
    principalType: 'ServicePrincipal'
  }
}

resource raAcr 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: acr
  name: guid(acr.id, identidad.id, rol.acrPull)
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', rol.acrPull)
    principalId: identidad.properties.principalId
    principalType: 'ServicePrincipal'
  }
}

resource raAppi 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: appInsights
  name: guid(appInsights.id, identidad.id, rol.monitoringPublisher)
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', rol.monitoringPublisher)
    principalId: identidad.properties.principalId
    principalType: 'ServicePrincipal'
  }
}

// Quien despliega puede cargar secretos en el vault (Owner no incluye el plano de datos de Key Vault con RBAC).
resource raKvUsuario 'Microsoft.Authorization/roleAssignments@2022-04-01' = if (!empty(idUsuarioDespliegue)) {
  scope: kv
  name: guid(kv.id, idUsuarioDespliegue, 'b86a8fe4-44ce-4948-aee5-eccb2c155cd7')
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', 'b86a8fe4-44ce-4948-aee5-eccb2c155cd7') // Key Vault Secrets Officer
    principalId: idUsuarioDespliegue
    principalType: 'User'
  }
}

// La identidad llama al modelo en Foundry con Entra ID (sin clave).
resource raFoundry 'Microsoft.Authorization/roleAssignments@2022-04-01' = if (crearFoundry) {
  scope: foundry
  name: guid(resourceGroup().id, 'aif', identidad.id, 'a97b65f3-24c7-4388-baec-2e87ef14eb2e')
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', 'a97b65f3-24c7-4388-baec-2e87ef14eb2e') // Cognitive Services User
    principalId: identidad.properties.principalId
    principalType: 'ServicePrincipal'
  }
}

// ---------------------------------------------------------------------
// Function App (Flex Consumption, Node 20): recibe el Service Hook y encola
// ---------------------------------------------------------------------
resource plan 'Microsoft.Web/serverfarms@2024-04-01' = {
  name: 'asp-${nombreBase}'
  location: location
  tags: tags
  kind: 'functionapp'
  sku: { tier: 'FlexConsumption', name: 'FC1' }
  properties: { reserved: true }
}

resource funcion 'Microsoft.Web/sites@2024-04-01' = {
  name: 'func-${nombreBase}-${sufijo}'
  location: location
  tags: tags
  kind: 'functionapp,linux'
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: { '${identidad.id}': {} }
  }
  properties: {
    serverFarmId: plan.id
    httpsOnly: true
    keyVaultReferenceIdentity: identidad.id
    functionAppConfig: {
      deployment: {
        storage: {
          type: 'blobContainer'
          value: '${storage.properties.primaryEndpoints.blob}${contPaquete.name}'
          authentication: {
            type: 'UserAssignedIdentity'
            userAssignedIdentityResourceId: identidad.id
          }
        }
      }
      scaleAndConcurrency: {
        maximumInstanceCount: 40
        instanceMemoryMB: 2048
      }
      runtime: { name: 'node', version: '20' }
    }
    siteConfig: {
      minTlsVersion: '1.2'
      ftpsState: 'Disabled'
      appSettings: [
        { name: 'AzureWebJobsStorage__accountName', value: storage.name }
        { name: 'AzureWebJobsStorage__credential', value: 'managedidentity' }
        { name: 'AzureWebJobsStorage__clientId', value: identidad.properties.clientId }
        { name: 'APPLICATIONINSIGHTS_CONNECTION_STRING', value: appInsights.properties.ConnectionString }
        { name: 'APPLICATIONINSIGHTS_AUTHENTICATION_STRING', value: 'ClientId=${identidad.properties.clientId};Authorization=AAD' }
        // Referencia a Key Vault: el valor nunca queda en la configuración.
        { name: 'HOOK_SECRET', value: '@Microsoft.KeyVault(VaultName=${kv.name};SecretName=HOOK-SECRET)' }
        { name: 'AZURE_CLIENT_ID', value: identidad.properties.clientId }
        { name: 'DRY_RUN', value: dryRun } // "false" solo tras la prueba con un PR [DEMO]
        { name: 'MODO_TRABAJO', value: 'encolar' } // en Azure, la Function solo encola; los jobs hacen el trabajo
        { name: 'STORAGE_ACCOUNT', value: storage.name } // estado y deduplicación en Blob (contenedor "estado")
        { name: 'ESTADO_DIR', value: '/tmp/estado' } // el paquete de la Function es de solo lectura
      ]
    }
  }
  dependsOn: [
    raBlob
    raCola
    raKv
  ]
}

// ---------------------------------------------------------------------
// Container Apps: entorno + jobs disparados por cola (KEDA, identidad administrada)
// ---------------------------------------------------------------------
resource entorno 'Microsoft.App/managedEnvironments@2024-03-01' = {
  name: 'cae-${nombreBase}'
  location: location
  tags: tags
  properties: {
    appLogsConfiguration: {
      destination: 'log-analytics'
      logAnalyticsConfiguration: {
        customerId: logs.properties.customerId
        sharedKey: logs.listKeys().primarySharedKey
      }
    }
    workloadProfiles: [
      { name: 'Consumption', workloadProfileType: 'Consumption' }
    ]
  }
}

var recursoFoundry = crearFoundry ? 'aif-${nombreBase}-${sufijo}' : foundryRecurso

// Variables comunes a los 3 jobs (sin secretos: todo con la identidad administrada)
var envComun = [
  { name: 'MODO_TRABAJO', value: 'worker' }
  { name: 'STORAGE_ACCOUNT', value: storage.name }
  { name: 'AZURE_CLIENT_ID', value: identidad.properties.clientId }
  { name: 'APPLICATIONINSIGHTS_CONNECTION_STRING', value: appInsights.properties.ConnectionString }
  { name: 'DRY_RUN', value: dryRun }
]
// Claude Code contra Microsoft Foundry, con Entra ID (sin clave): CLAUDE_CODE_USE_FOUNDRY + recurso + despliegue.
var envIa = [
  { name: 'CLAUDE_CODE_USE_FOUNDRY', value: '1' }
  { name: 'ANTHROPIC_FOUNDRY_RESOURCE', value: recursoFoundry }
  { name: 'ANTHROPIC_DEFAULT_SONNET_MODEL', value: foundryModeloSonnet }
  { name: 'ANTHROPIC_DEFAULT_HAIKU_MODEL', value: foundryModeloSonnet } // tareas de fondo con el mismo despliegue
  { name: 'CLAUDE_MODELO', value: 'sonnet' }
  { name: 'PRESUPUESTO_USD', value: '1' } // --max-budget-usd por ejecución
  { name: 'TIMEOUT_MINUTOS', value: '5' }
]

var trabajos = concat([
  { nombre: 'job-revision-pr', cola: 'revisiones', cpu: '0.5', memoria: '1Gi', timeout: 600, ia: true }
  { nombre: 'job-matriz', cola: 'matrices', cpu: '0.5', memoria: '1Gi', timeout: 600, ia: true }
], crearJobE2e ? [
  { nombre: 'job-e2e', cola: 'pruebas', cpu: '2.0', memoria: '4Gi', timeout: 1200, ia: false }
] : [])

resource jobs 'Microsoft.App/jobs@2025-01-01' = [for j in trabajos: {
  name: j.nombre
  location: location
  tags: tags
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: { '${identidad.id}': {} }
  }
  properties: {
    environmentId: entorno.id
    workloadProfileName: 'Consumption'
    configuration: {
      triggerType: 'Event'
      replicaTimeout: j.timeout
      replicaRetryLimit: 0 // sin reintentos automáticos de la IA (control de costo)
      registries: [
        { server: acr.properties.loginServer, identity: identidad.id }
      ]
      eventTriggerConfig: {
        parallelism: 1
        replicaCompletionCount: 1
        scale: {
          minExecutions: 0
          maxExecutions: 1 // un mensaje a la vez, como en local
          pollingInterval: 30
          rules: [
            {
              name: 'cola-${j.cola}'
              type: 'azure-queue'
              metadata: {
                accountName: storage.name
                queueName: j.cola
                queueLength: '1'
              }
              identity: identidad.id
            }
          ]
        }
      }
    }
    template: {
      containers: [
        {
          name: j.nombre
          image: j.ia ? imagenWorker : imagenE2e
          resources: { cpu: json(j.cpu), memory: j.memoria }
          env: concat(envComun, j.ia ? envIa : [], [ { name: 'COLA', value: j.cola } ])
        }
      ]
    }
  }
  dependsOn: [
    raAcr
    raCola
    raBlob
    raKv
  ]
}]

// ---------------------------------------------------------------------
// Opcional: Static Web App (Free) para el dashboard
// ---------------------------------------------------------------------
resource swa 'Microsoft.Web/staticSites@2024-04-01' = if (crearDashboard) {
  name: 'stapp-${nombreBase}'
  location: 'eastus2' // SWA solo existe en algunas regiones
  tags: tags
  sku: { name: 'Free', tier: 'Free' }
  properties: {}
}

// ---------------------------------------------------------------------
// Opcional: cuenta de Microsoft Foundry (AI Services). El modelo de Claude se
// despliega después desde el catálogo (depende de región y disponibilidad).
// ---------------------------------------------------------------------
resource foundry 'Microsoft.CognitiveServices/accounts@2024-10-01' = if (crearFoundry) {
  name: 'aif-${nombreBase}-${sufijo}'
  location: location
  tags: tags
  kind: 'AIServices'
  sku: { name: 'S0' }
  identity: { type: 'SystemAssigned' }
  properties: {
    customSubDomainName: 'aif-${nombreBase}-${sufijo}'
    publicNetworkAccess: 'Enabled'
    disableLocalAuth: true // solo Entra ID (identidad administrada)
  }
}

// ---------------------------------------------------------------------
// Presupuesto con alertas al 50 %, 80 % y 100 %
// ---------------------------------------------------------------------
resource presupuesto 'Microsoft.Consumption/budgets@2023-11-01' = {
  name: 'budget-${nombreBase}'
  properties: {
    category: 'Cost'
    amount: presupuestoUsd
    timeGrain: 'Monthly'
    timePeriod: { startDate: presupuestoInicio }
    notifications: {
      al50: { enabled: true, operator: 'GreaterThan', threshold: 50, contactEmails: [ correoAlertas ], thresholdType: 'Actual' }
      al80: { enabled: true, operator: 'GreaterThan', threshold: 80, contactEmails: [ correoAlertas ], thresholdType: 'Actual' }
      al100: { enabled: true, operator: 'GreaterThan', threshold: 100, contactEmails: [ correoAlertas ], thresholdType: 'Forecasted' }
    }
  }
}

// ---------------------------------------------------------------------
output urlServiceHook string = 'https://${funcion.properties.defaultHostName}/api/devops-evento'
output identidadClientId string = identidad.properties.clientId
output identidadPrincipalId string = identidad.properties.principalId
output keyVault string = kv.name
output acrLoginServer string = acr.properties.loginServer
output storageAccount string = storage.name
output dashboardUrl string = crearDashboard ? 'https://${swa!.properties.defaultHostname}' : '(sin Static Web App)'

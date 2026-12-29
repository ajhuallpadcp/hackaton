// =====================================================================
// Trazabilidad Viva · F7 HÍBRIDO
// En Azure solo: Function que recibe el Service Hook y encola + Storage + Key Vault + App Insights + presupuesto.
// En el PC de Alexander: el host local (MODO_TRABAJO=pc) procesa las colas con az login y Claude Code local.
// Sin Container Apps, ACR, Static Web App ni Foundry.
//
// Reglas (suscripción compartida): todo dentro de rg-hackathon-trazabilidad, prefijo hktraz, despliegue
// Incremental, roles solo con alcance a recursos de este grupo, presupuesto con alcance al grupo.
//   az deployment group what-if -g rg-hackathon-trazabilidad --mode Incremental -f infra/hibrido.bicep -p ...
// =====================================================================
targetScope = 'resourceGroup'

param location string = resourceGroup().location

@minLength(3)
@maxLength(8)
param sufijo string = 'dcp26'

@description('Correo de las alertas del presupuesto (se pasa al desplegar; no se guarda en el repo).')
param correoAlertas string

param presupuestoUsd int = 50

@description('Primer día del mes de inicio del presupuesto (yyyy-MM-01).')
param presupuestoInicio string

@description('Object id del usuario que corre el worker en su PC: recibe acceso a colas/blobs y a cargar HOOK-SECRET.')
param idUsuario string

@allowed([ 'true', 'false' ])
param dryRun string = 'true'

var p = 'hktraz'
@description('Correo del responsable (etiqueta). Se pasa al desplegar; no se guarda en el repo.')
param responsable string

var tags = {
  proyecto: 'hackathon-trazabilidad'
  responsable: responsable
  equipo: 'Alexander-Andrea-Frank'
  'borrar-despues': '2027-01-15'
}
var colas = [ 'revisiones', 'pruebas', 'matrices' ]
var rol = {
  queueContributor: '974c5e8b-45b9-4653-ba55-5f855dd0fb88' // Storage Queue Data Contributor
  blobContributor: 'ba92f5b4-2d11-453d-a403-e96b0029c9fe' // Storage Blob Data Contributor (mínimo privilegio)
  kvSecretsUser: '4633458b-17de-408a-b874-0445c86b69e6' // Key Vault Secrets User
  kvSecretsOfficer: 'b86a8fe4-44ce-4948-aee5-eccb2c155cd7' // Key Vault Secrets Officer
  monitoringPublisher: '3913510d-42f4-4e42-8a64-420c390055eb' // Monitoring Metrics Publisher
}

resource identidad 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: '${p}-id'
  location: location
  tags: tags
}

resource logs 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: '${p}-log'
  location: location
  tags: tags
  properties: {
    sku: { name: 'PerGB2018' }
    retentionInDays: 30
    workspaceCapping: { dailyQuotaGb: 1 }
  }
}

resource appInsights 'Microsoft.Insights/components@2020-02-02' = {
  name: '${p}-appi'
  location: location
  kind: 'web'
  tags: tags
  properties: {
    Application_Type: 'web'
    WorkspaceResourceId: logs.id
  }
}

resource storage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: '${p}st${sufijo}'
  location: location
  tags: tags
  sku: { name: 'Standard_LRS' }
  kind: 'StorageV2'
  properties: {
    minimumTlsVersion: 'TLS1_2'
    allowBlobPublicAccess: false
    allowSharedKeyAccess: false // sin claves ni cadenas de conexión: solo Entra ID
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

resource kv 'Microsoft.KeyVault/vaults@2023-07-01' = {
  name: '${p}-kv-${sufijo}'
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

// ---- Roles: alcance = cada recurso de este grupo (nada a nivel de grupo ni de suscripción) ----
resource raColaId 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: storage
  name: guid(storage.id, identidad.id, rol.queueContributor)
  properties: { roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', rol.queueContributor), principalId: identidad.properties.principalId, principalType: 'ServicePrincipal' }
}
resource raBlobId 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: storage
  name: guid(storage.id, identidad.id, rol.blobContributor)
  properties: { roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', rol.blobContributor), principalId: identidad.properties.principalId, principalType: 'ServicePrincipal' }
}
resource raKvId 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: kv
  name: guid(kv.id, identidad.id, rol.kvSecretsUser)
  properties: { roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', rol.kvSecretsUser), principalId: identidad.properties.principalId, principalType: 'ServicePrincipal' }
}
resource raAppiId 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: appInsights
  name: guid(appInsights.id, identidad.id, rol.monitoringPublisher)
  properties: { roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', rol.monitoringPublisher), principalId: identidad.properties.principalId, principalType: 'ServicePrincipal' }
}
// El PC de Alexander (az login) lee/escribe colas y estado, y carga HOOK-SECRET.
resource raColaUsr 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: storage
  name: guid(storage.id, idUsuario, rol.queueContributor)
  properties: { roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', rol.queueContributor), principalId: idUsuario, principalType: 'User' }
}
resource raBlobUsr 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: storage
  name: guid(storage.id, idUsuario, rol.blobContributor)
  properties: { roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', rol.blobContributor), principalId: idUsuario, principalType: 'User' }
}
resource raKvUsr 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: kv
  name: guid(kv.id, idUsuario, rol.kvSecretsOfficer)
  properties: { roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', rol.kvSecretsOfficer), principalId: idUsuario, principalType: 'User' }
}

// ---- Function App (Flex Consumption, Node 24): recibe el Service Hook y solo encola ----
resource plan 'Microsoft.Web/serverfarms@2024-04-01' = {
  name: '${p}-plan'
  location: location
  tags: tags
  kind: 'functionapp'
  sku: { tier: 'FlexConsumption', name: 'FC1' }
  properties: { reserved: true }
}

resource funcion 'Microsoft.Web/sites@2024-04-01' = {
  name: '${p}-func-${sufijo}'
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
          authentication: { type: 'UserAssignedIdentity', userAssignedIdentityResourceId: identidad.id }
        }
      }
      scaleAndConcurrency: { maximumInstanceCount: 40, instanceMemoryMB: 2048 }
      runtime: { name: 'node', version: '24' }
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
        { name: 'HOOK_SECRET', value: '@Microsoft.KeyVault(VaultName=${kv.name};SecretName=HOOK-SECRET)' }
        { name: 'AZURE_CLIENT_ID', value: identidad.properties.clientId }
        { name: 'DRY_RUN', value: dryRun }
        { name: 'MODO_TRABAJO', value: 'encolar' }
        { name: 'STORAGE_ACCOUNT', value: storage.name }
        { name: 'ESTADO_DIR', value: '/tmp/estado' }
      ]
    }
  }
  dependsOn: [ raBlobId, raColaId, raKvId ]
}

// ---- Presupuesto con alcance a ESTE grupo de recursos (no a la suscripción) ----
resource presupuesto 'Microsoft.Consumption/budgets@2023-11-01' = {
  name: '${p}-presupuesto'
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

output urlServiceHook string = 'https://${funcion.properties.defaultHostName}/api/devops-evento'
output storageAccount string = storage.name
output keyVault string = kv.name
output funcion string = funcion.name

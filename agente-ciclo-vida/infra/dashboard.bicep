// Publicación del dashboard de trazabilidad para gerencia (plan en recursos\07-plan-dashboard-azure.md).
// Solo crea la Static Web App (plan Free) dentro de rg-hackathon-trazabilidad. NO desplegado todavía.
// Despliegue (modo Incremental, con PIM activo y tras revisar el what-if):
//   az deployment group what-if  -g rg-hackathon-trazabilidad -f infra/dashboard.bicep -p responsable=<correo>
//   az deployment group create   -g rg-hackathon-trazabilidad -f infra/dashboard.bicep -p responsable=<correo> --mode Incremental -n hktraz-dashboard-1
targetScope = 'resourceGroup'

@description('Prefijo único de los recursos del equipo.')
param prefijo string = 'hktraz'

@description('Región de la Static Web App (eastus2 está entre las regiones admitidas).')
param ubicacion string = 'eastus2'

@description('Correo del responsable, para la etiqueta.')
param responsable string

var etiquetas = {
  proyecto: 'hackathon-trazabilidad'
  responsable: responsable
  equipo: 'Alexander-Andrea-Frank'
  'borrar-despues': '2027-01-15'
}

resource dashboard 'Microsoft.Web/staticSites@2023-12-01' = {
  name: '${prefijo}-dashboard'
  location: ubicacion
  tags: etiquetas
  sku: {
    name: 'Free'
    tier: 'Free'
  }
  properties: {
    // Sin repositorio enlazado: el worker sube el HTML con el token de despliegue.
    allowConfigFileUpdates: true
    stagingEnvironmentPolicy: 'Disabled'
  }
}

output url string = 'https://${dashboard.properties.defaultHostname}'
output nombre string = dashboard.name

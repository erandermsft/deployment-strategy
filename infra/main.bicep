targetScope = 'subscription'

@minLength(1)
@maxLength(64)
@description('Name of the environment (used for resource naming)')
param environmentName string

@minLength(1)
@description('Primary location for all resources')
param location string

@description('App Service Plan SKU (S1 or higher required for deployment slots)')
param appServicePlanSku string = 'S1'

var resourceSuffix = take(uniqueString(subscription().id, environmentName, location), 6)
var tags = { 'azd-env-name': environmentName }
var appServiceName = 'app-${environmentName}-${resourceSuffix}'

resource rg 'Microsoft.Resources/resourceGroups@2023-07-01' = {
  name: 'rg-${environmentName}'
  location: location
  tags: tags
}

module monitoring './modules/monitoring.bicep' = {
  name: 'monitoring'
  scope: rg
  params: {
    name: environmentName
    location: location
    tags: tags
  }
}

module appservice './modules/appservice.bicep' = {
  name: 'appservice'
  scope: rg
  params: {
    name: appServiceName
    location: location
    tags: tags
    appServicePlanSku: appServicePlanSku
    applicationInsightsConnectionString: monitoring.outputs.applicationInsightsConnectionString
    applicationInsightsName: monitoring.outputs.applicationInsightsName
  }
}

output AZURE_RESOURCE_GROUP string = rg.name
output AZURE_APP_SERVICE_NAME string = appservice.outputs.appServiceName
output AZURE_APP_SERVICE_STAGING_SLOT string = appservice.outputs.stagingSlotName
output APP_URL string = appservice.outputs.appUrl
output STAGING_URL string = appservice.outputs.stagingUrl
output APPLICATIONINSIGHTS_NAME string = monitoring.outputs.applicationInsightsName

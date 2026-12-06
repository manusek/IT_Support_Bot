resource "azapi_resource" "main" {
  type      = "Microsoft.App/managedEnvironments@2025-10-02-preview"
  name      = var.name
  parent_id = var.resource_group_id
  location  = var.location
  tags      = var.tags
  body = {
    properties = {
      environmentMode = "WorkloadProfiles"
      workloadProfiles = [
        {
          name                = "Consumption"
          workloadProfileType = "Consumption"
        }
      ]
      appLogsConfiguration = {
        destination = "log-analytics"
        logAnalyticsConfiguration = {
          customerId = var.log_analytics_workspace_customer_id
          sharedKey  = var.log_analytics_workspace_shared_key
        }
      }
    }
  }

  schema_validation_enabled = false
}

output "id" {
  description = "Log Analytics workspace resource ID."
  value       = azurerm_log_analytics_workspace.main.id
}

output "customer_id" {
  description = "Log Analytics workspace customer ID."
  value       = azurerm_log_analytics_workspace.main.workspace_id
}

output "primary_shared_key" {
  description = "Log Analytics workspace primary shared key."
  value       = azurerm_log_analytics_workspace.main.primary_shared_key
  sensitive   = true
}

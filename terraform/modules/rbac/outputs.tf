output "acr_push_role_assignment_id" {
  description = "ID of the ACR push role assignment."
  value       = azurerm_role_assignment.acr_push.id
}

output "container_app_role_assignment_id" {
  description = "ID of the Container App deployment role assignment."
  value       = azurerm_role_assignment.container_app_contributor.id
}

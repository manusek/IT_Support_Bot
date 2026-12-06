output "login_server" {
  description = "Container Registry login server."
  value       = azurerm_container_registry.main.login_server
}

output "id" {
  description = "Container Registry resource ID."
  value       = azurerm_container_registry.main.id
}

output "admin_username" {
  description = "Container Registry admin username."
  value       = azurerm_container_registry.main.admin_username
}

output "admin_password" {
  description = "Container Registry admin password."
  value       = azurerm_container_registry.main.admin_password
  sensitive   = true
}

output "resource_group_name" {
  description = "Created resource group name."
  value       = azurerm_resource_group.main.name
}

output "container_registry_login_server" {
  description = "Container Registry login server."
  value       = azurerm_container_registry.main.login_server
}

output "container_app_url" {
  description = "URL of the deployed bot."
  value       = "https://${azurerm_container_app.bot.latest_revision_fqdn}"
}

output "key_vault_name" {
  description = "Key Vault name used for app secrets."
  value       = azurerm_key_vault.main.name
}

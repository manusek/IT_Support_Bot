output "resource_group_name" {
  description = "Created resource group name."
  value       = module.rg.name
}

output "container_registry_login_server" {
  description = "Container Registry login server."
  value       = module.acr.login_server
}

output "container_app_url" {
  description = "URL of the deployed bot."
  value       = "https://${module.container_app.latest_revision_fqdn}"
}

output "key_vault_name" {
  description = "Key Vault name used for app secrets."
  value       = module.key_vault.name
}

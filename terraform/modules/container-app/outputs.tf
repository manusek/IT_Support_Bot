output "latest_revision_fqdn" {
  description = "FQDN of the latest Container App revision."
  value       = azurerm_container_app.bot.latest_revision_fqdn
}

output "id" {
  description = "Container App resource ID."
  value       = azurerm_container_app.bot.id
}

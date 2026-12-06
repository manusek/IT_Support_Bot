output "id" {
  description = "Key Vault resource ID."
  value       = azurerm_key_vault.main.id
}

output "name" {
  description = "Key Vault name."
  value       = azurerm_key_vault.main.name
}

output "secret_ids" {
  description = "Key Vault secret resource IDs."
  value = {
    slack_bot_token      = azurerm_key_vault_secret.slack_bot_token.id
    slack_app_token      = azurerm_key_vault_secret.slack_app_token.id
    slack_signing_secret = azurerm_key_vault_secret.slack_signing_secret.id
    jira_host            = azurerm_key_vault_secret.jira_host.id
    jira_email           = azurerm_key_vault_secret.jira_email.id
    jira_api_token       = azurerm_key_vault_secret.jira_api_token.id
    jira_browse_url      = azurerm_key_vault_secret.jira_browse_url.id
    itsupport_channel_id = azurerm_key_vault_secret.itsupport_channel_id.id
    managers_channel_id  = azurerm_key_vault_secret.managers_channel_id.id
  }
}

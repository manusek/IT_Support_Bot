resource "azurerm_key_vault" "main" {
  name                        = var.name
  location                    = var.location
  resource_group_name         = var.resource_group_name
  enabled_for_disk_encryption = true
  tenant_id                   = var.tenant_id
  soft_delete_retention_days  = 7
  purge_protection_enabled    = false
  sku_name                    = "standard"
  tags                        = var.tags
}

resource "azurerm_key_vault_secret" "slack_bot_token" {
  name         = "slack-bot-token"
  value        = var.secrets.slack_bot_token
  key_vault_id = azurerm_key_vault.main.id
}

resource "azurerm_key_vault_secret" "slack_app_token" {
  name         = "slack-app-token"
  value        = var.secrets.slack_app_token
  key_vault_id = azurerm_key_vault.main.id
}

resource "azurerm_key_vault_secret" "slack_signing_secret" {
  name         = "slack-signing-secret"
  value        = var.secrets.slack_signing_secret
  key_vault_id = azurerm_key_vault.main.id
}

resource "azurerm_key_vault_secret" "jira_host" {
  name         = "jira-host"
  value        = var.secrets.jira_host
  key_vault_id = azurerm_key_vault.main.id
}

resource "azurerm_key_vault_secret" "jira_email" {
  name         = "jira-email"
  value        = var.secrets.jira_email
  key_vault_id = azurerm_key_vault.main.id
}

resource "azurerm_key_vault_secret" "jira_api_token" {
  name         = "jira-api-token"
  value        = var.secrets.jira_api_token
  key_vault_id = azurerm_key_vault.main.id
}

resource "azurerm_key_vault_secret" "jira_browse_url" {
  name         = "jira-browse-url"
  value        = var.secrets.jira_browse_url
  key_vault_id = azurerm_key_vault.main.id
}

resource "azurerm_key_vault_secret" "itsupport_channel_id" {
  name         = "itsupport-channel-id"
  value        = var.secrets.itsupport_channel_id
  key_vault_id = azurerm_key_vault.main.id
}

resource "azurerm_key_vault_secret" "managers_channel_id" {
  name         = "managers-channel-id"
  value        = var.secrets.managers_channel_id
  key_vault_id = azurerm_key_vault.main.id
}

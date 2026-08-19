data "azurerm_client_config" "current" {}

resource "azurerm_resource_group" "main" {
  name     = var.resource_group_name
  location = var.location

  tags = {
    environment = var.environment
    app         = "it-support-bot"
  }
}

resource "azurerm_log_analytics_workspace" "main" {
  name                = var.log_analytics_workspace_name
  location            = azurerm_resource_group.main.location
  resource_group_name = azurerm_resource_group.main.name
  sku                 = "PerGB2018"
  retention_in_days   = 30

  tags = {
    environment = var.environment
    app         = "it-support-bot"
  }
}

resource "azurerm_container_registry" "main" {
  name                          = lower(replace(var.acr_name, "/[^a-z0-9]/", ""))
  resource_group_name           = azurerm_resource_group.main.name
  location                      = azurerm_resource_group.main.location
  sku                           = "Basic"
  admin_enabled                 = true
  public_network_access_enabled = true

  tags = {
    environment = var.environment
    app         = "it-support-bot"
  }
}

resource "azurerm_container_app_environment" "main" {
  name                       = var.container_app_environment_name
  location                   = azurerm_resource_group.main.location
  resource_group_name        = azurerm_resource_group.main.name
  log_analytics_workspace_id = azurerm_log_analytics_workspace.main.id

  tags = {
    environment = var.environment
    app         = "it-support-bot"
  }
}

resource "azurerm_key_vault" "main" {
  name                        = var.key_vault_name
  location                    = azurerm_resource_group.main.location
  resource_group_name         = azurerm_resource_group.main.name
  enabled_for_disk_encryption = true
  tenant_id                   = data.azurerm_client_config.current.tenant_id
  soft_delete_retention_days  = 7
  purge_protection_enabled    = false
  sku_name                    = "standard"

  tags = {
    environment = var.environment
    app         = "it-support-bot"
  }
}

resource "azurerm_key_vault_access_policy" "container_app" {
  key_vault_id = azurerm_key_vault.main.id
  tenant_id    = data.azurerm_client_config.current.tenant_id
  object_id    = azurerm_container_app.bot.identity[0].principal_id

  secret_permissions = [
    "Get",
  ]
}

resource "azurerm_key_vault_secret" "slack_bot_token" {
  name         = "slack-bot-token"
  value        = var.slack_bot_token
  key_vault_id = azurerm_key_vault.main.id
}

resource "azurerm_key_vault_secret" "slack_app_token" {
  name         = "slack-app-token"
  value        = var.slack_app_token
  key_vault_id = azurerm_key_vault.main.id
}

resource "azurerm_key_vault_secret" "slack_signing_secret" {
  name         = "slack-signing-secret"
  value        = var.slack_signing_secret
  key_vault_id = azurerm_key_vault.main.id
}

resource "azurerm_key_vault_secret" "jira_host" {
  name         = "jira-host"
  value        = var.jira_host
  key_vault_id = azurerm_key_vault.main.id
}

resource "azurerm_key_vault_secret" "jira_email" {
  name         = "jira-email"
  value        = var.jira_email
  key_vault_id = azurerm_key_vault.main.id
}

resource "azurerm_key_vault_secret" "jira_api_token" {
  name         = "jira-api-token"
  value        = var.jira_api_token
  key_vault_id = azurerm_key_vault.main.id
}

resource "azurerm_key_vault_secret" "jira_browse_url" {
  name         = "jira-browse-url"
  value        = var.jira_browse_url
  key_vault_id = azurerm_key_vault.main.id
}

resource "azurerm_key_vault_secret" "itsupport_channel_id" {
  name         = "itsupport-channel-id"
  value        = var.itsupport_channel_id
  key_vault_id = azurerm_key_vault.main.id
}

resource "azurerm_key_vault_secret" "managers_channel_id" {
  name         = "managers-channel-id"
  value        = var.managers_channel_id
  key_vault_id = azurerm_key_vault.main.id
}

resource "azurerm_container_app" "bot" {
  name                         = var.container_app_name
  resource_group_name          = azurerm_resource_group.main.name
  container_app_environment_id = azurerm_container_app_environment.main.id
  revision_mode                = "Single"
  tags = {
    environment = var.environment
    app         = "it-support-bot"
  }

  identity {
    type = "SystemAssigned"
  }

  secret {
    name  = "acr-password"
    value = azurerm_container_registry.main.admin_password
  }

  secret {
    name = "slack-bot-token"
    # This value is retrieved from Key Vault by the app identity.
    key_vault_secret_id = azurerm_key_vault_secret.slack_bot_token.id
  }

  secret {
    name                = "slack-app-token"
    key_vault_secret_id = azurerm_key_vault_secret.slack_app_token.id
  }

  secret {
    name                = "slack-signing-secret"
    key_vault_secret_id = azurerm_key_vault_secret.slack_signing_secret.id
  }

  secret {
    name                = "jira-host"
    key_vault_secret_id = azurerm_key_vault_secret.jira_host.id
  }

  secret {
    name                = "jira-email"
    key_vault_secret_id = azurerm_key_vault_secret.jira_email.id
  }

  secret {
    name                = "jira-api-token"
    key_vault_secret_id = azurerm_key_vault_secret.jira_api_token.id
  }

  secret {
    name                = "jira-browse-url"
    key_vault_secret_id = azurerm_key_vault_secret.jira_browse_url.id
  }

  secret {
    name                = "itsupport-channel-id"
    key_vault_secret_id = azurerm_key_vault_secret.itsupport_channel_id.id
  }

  secret {
    name                = "managers-channel-id"
    key_vault_secret_id = azurerm_key_vault_secret.managers_channel_id.id
  }

  registry {
    server               = azurerm_container_registry.main.login_server
    username             = azurerm_container_registry.main.admin_username
    password_secret_name = "acr-password"
  }

  ingress {
    external_enabled = true
    target_port      = 3000
    transport        = "auto"

    traffic_weight {
      percentage      = 100
      latest_revision = true
    }
  }

  template {
    min_replicas = 1
    max_replicas = 2

    container {
      name   = "it-support-bot"
      image  = "${azurerm_container_registry.main.login_server}/${var.image_name}:${var.image_tag}"
      cpu    = 0.5
      memory = "1Gi"

      env {
        name        = "SLACK_BOT_TOKEN"
        secret_name = "slack-bot-token"
      }

      env {
        name        = "SLACK_APP_TOKEN"
        secret_name = "slack-app-token"
      }

      env {
        name        = "SLACK_SIGNING_SECRET"
        secret_name = "slack-signing-secret"
      }

      env {
        name        = "JIRA_HOST"
        secret_name = "jira-host"
      }

      env {
        name        = "JIRA_EMAIL"
        secret_name = "jira-email"
      }

      env {
        name        = "JIRA_API_TOKEN"
        secret_name = "jira-api-token"
      }

      env {
        name        = "JIRA_BROWSE_URL"
        secret_name = "jira-browse-url"
      }

      env {
        name        = "ITSUPPORT_CHANNEL_ID"
        secret_name = "itsupport-channel-id"
      }

      env {
        name        = "MANAGERS_CHANNEL_ID"
        secret_name = "managers-channel-id"
      }

      env {
        name  = "NODE_ENV"
        value = "production"
      }

      liveness_probe {
        transport = "http"
        port      = 3000
        path      = "/"
      }

      readiness_probe {
        transport = "http"
        port      = 3000
        path      = "/"
      }
    }
  }
}

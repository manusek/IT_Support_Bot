data "azurerm_client_config" "current" {}

locals {
  common_tags = {
    environment = var.environment
    app         = "it-support-bot"
  }
}

module "rg" {
  source = "./modules/rg"

  name     = var.resource_group_name
  location = var.location
  tags     = local.common_tags
}

module "log_analytics" {
  source = "./modules/log-analytics"

  name                = var.log_analytics_workspace_name
  location            = module.rg.location
  resource_group_name = module.rg.name
  tags                = local.common_tags
}

module "acr" {
  source = "./modules/acr"

  name                = var.acr_name
  location            = module.rg.location
  resource_group_name = module.rg.name
  tags                = local.common_tags
}

module "key_vault" {
  source = "./modules/key-vault"

  name                = var.key_vault_name
  location            = module.rg.location
  resource_group_name = module.rg.name
  tenant_id           = data.azurerm_client_config.current.tenant_id
  deployer_object_id  = data.azurerm_client_config.current.object_id
  secrets = {
    slack_bot_token      = var.slack_bot_token
    slack_app_token      = var.slack_app_token
    slack_signing_secret = var.slack_signing_secret
    jira_host            = var.jira_host
    jira_email           = var.jira_email
    jira_api_token       = var.jira_api_token
    jira_browse_url      = var.jira_browse_url
    itsupport_channel_id = var.itsupport_channel_id
    managers_channel_id  = var.managers_channel_id
  }
  tags = local.common_tags
}

module "container_app_environment" {
  source = "./modules/container-app-environment"

  name                                = var.container_app_environment_name
  location                            = coalesce(var.container_app_location, module.rg.location)
  resource_group_id                   = module.rg.id
  log_analytics_workspace_customer_id = module.log_analytics.customer_id
  log_analytics_workspace_shared_key  = module.log_analytics.primary_shared_key
  tags                                = local.common_tags
}

module "container_app" {
  source = "./modules/container-app"

  name                         = var.container_app_name
  resource_group_name          = module.rg.name
  container_app_environment_id = module.container_app_environment.id
  key_vault_id                 = module.key_vault.id
  tenant_id                    = data.azurerm_client_config.current.tenant_id
  acr_login_server             = module.acr.login_server
  acr_admin_username           = module.acr.admin_username
  acr_admin_password           = module.acr.admin_password
  image_name                   = var.image_name
  image_tag                    = var.image_tag
  key_vault_secret_ids = {
    "slack-bot-token"      = module.key_vault.secret_ids["slack_bot_token"]
    "slack-app-token"      = module.key_vault.secret_ids["slack_app_token"]
    "slack-signing-secret" = module.key_vault.secret_ids["slack_signing_secret"]
    "jira-host"            = module.key_vault.secret_ids["jira_host"]
    "jira-email"           = module.key_vault.secret_ids["jira_email"]
    "jira-api-token"       = module.key_vault.secret_ids["jira_api_token"]
    "jira-browse-url"      = module.key_vault.secret_ids["jira_browse_url"]
    "itsupport-channel-id" = module.key_vault.secret_ids["itsupport_channel_id"]
    "managers-channel-id"  = module.key_vault.secret_ids["managers_channel_id"]
  }
  secret_environment_variables = {
    SLACK_BOT_TOKEN      = "slack-bot-token"
    SLACK_APP_TOKEN      = "slack-app-token"
    SLACK_SIGNING_SECRET = "slack-signing-secret"
    JIRA_HOST            = "jira-host"
    JIRA_EMAIL           = "jira-email"
    JIRA_API_TOKEN       = "jira-api-token"
    JIRA_BROWSE_URL      = "jira-browse-url"
    ITSUPPORT_CHANNEL_ID = "itsupport-channel-id"
    MANAGERS_CHANNEL_ID  = "managers-channel-id"
  }
  tags = local.common_tags
}

module "rbac" {
  source = "./modules/rbac"

  principal_id     = var.github_actions_principal_id
  acr_id           = module.acr.id
  container_app_id = module.container_app.id
}

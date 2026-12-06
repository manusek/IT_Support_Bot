variable "location" {
  description = "Azure region for all resources."
  type        = string
  default     = "westeurope"
}

variable "container_app_location" {
  description = "Optional Azure region override for Container Apps."
  type        = string
  default     = null
}

variable "environment" {
  description = "Deployment environment name."
  type        = string
  default     = "dev"
}

variable "resource_group_name" {
  description = "Resource group name for the bot deployment."
  type        = string
  default     = "rg-it-support-bot"
}

variable "acr_name" {
  description = "Globally unique Azure Container Registry name."
  type        = string
  default     = "itsupportbotacr"
}

variable "log_analytics_workspace_name" {
  description = "Log Analytics workspace name used by Container Apps environment."
  type        = string
  default     = "law-it-support-bot"
}

variable "container_app_environment_name" {
  description = "Azure Container Apps environment name."
  type        = string
  default     = "cae-it-support-bot"
}

variable "container_app_name" {
  description = "Name of the Container App running the bot."
  type        = string
  default     = "it-support-bot"
}

variable "image_name" {
  description = "Docker image repository name in ACR."
  type        = string
  default     = "it-support-bot"
}

variable "image_tag" {
  description = "Docker image tag to deploy."
  type        = string
  default     = "latest"
}

variable "github_actions_principal_id" {
  description = "Object ID of the service principal used by the GitHub Actions workflow."
  type        = string
}

variable "key_vault_name" {
  description = "Azure Key Vault name used to store bot secrets."
  type        = string
  default     = "kv-it-support-bot"
}

variable "slack_bot_token" {
  description = "Slack bot token (xoxb-...)."
  type        = string
  sensitive   = true
}

variable "slack_app_token" {
  description = "Slack app token (xapp-...)."
  type        = string
  sensitive   = true
}

variable "slack_signing_secret" {
  description = "Slack signing secret."
  type        = string
  sensitive   = true
}

variable "jira_host" {
  description = "Jira Cloud URL, e.g. https://your-org.atlassian.net."
  type        = string
}

variable "jira_email" {
  description = "Jira account email used for API access."
  type        = string
}

variable "jira_api_token" {
  description = "Jira API token."
  type        = string
  sensitive   = true
}

variable "jira_browse_url" {
  description = "Public Jira browse URL for ticket links."
  type        = string
}

variable "itsupport_channel_id" {
  description = "Slack channel ID where IT tickets are posted."
  type        = string
}

variable "managers_channel_id" {
  description = "Slack channel ID for manager approvals."
  type        = string
}

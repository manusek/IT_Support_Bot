variable "name" {
  description = "Key Vault name."
  type        = string
}

variable "location" {
  description = "Azure region for Key Vault."
  type        = string
}

variable "resource_group_name" {
  description = "Resource group containing Key Vault."
  type        = string
}

variable "tenant_id" {
  description = "Azure tenant ID."
  type        = string
}

variable "deployer_object_id" {
  description = "Object ID of the identity running Terraform."
  type        = string
}

variable "secrets" {
  description = "Application secrets stored in Key Vault."
  type = object({
    slack_bot_token      = string
    slack_app_token      = string
    slack_signing_secret = string
    jira_host            = string
    jira_email           = string
    jira_api_token       = string
    jira_browse_url      = string
    itsupport_channel_id = string
    managers_channel_id  = string
  })
  sensitive = true
}

variable "tags" {
  description = "Tags applied to Key Vault."
  type        = map(string)
}

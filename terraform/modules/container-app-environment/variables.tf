variable "name" {
  description = "Container Apps environment name."
  type        = string
}

variable "location" {
  description = "Azure region for the environment."
  type        = string
}

variable "resource_group_id" {
  description = "Resource group ID containing the environment."
  type        = string
}

variable "log_analytics_workspace_customer_id" {
  description = "Log Analytics workspace customer ID."
  type        = string
}

variable "log_analytics_workspace_shared_key" {
  description = "Log Analytics workspace shared key."
  type        = string
  sensitive   = true
}

variable "tags" {
  description = "Tags applied to the environment."
  type        = map(string)
}

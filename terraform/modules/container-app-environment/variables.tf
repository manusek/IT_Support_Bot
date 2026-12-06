variable "name" {
  description = "Container Apps environment name."
  type        = string
}

variable "location" {
  description = "Azure region for the environment."
  type        = string
}

variable "resource_group_name" {
  description = "Resource group containing the environment."
  type        = string
}

variable "log_analytics_workspace_id" {
  description = "Log Analytics workspace resource ID."
  type        = string
}

variable "tags" {
  description = "Tags applied to the environment."
  type        = map(string)
}

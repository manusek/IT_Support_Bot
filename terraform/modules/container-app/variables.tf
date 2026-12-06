variable "name" {
  description = "Container App name."
  type        = string
}

variable "resource_group_name" {
  description = "Resource group containing the Container App."
  type        = string
}

variable "container_app_environment_id" {
  description = "Container Apps environment resource ID."
  type        = string
}

variable "key_vault_id" {
  description = "Key Vault resource ID."
  type        = string
}

variable "tenant_id" {
  description = "Azure tenant ID."
  type        = string
}

variable "acr_login_server" {
  description = "Container Registry login server."
  type        = string
}

variable "acr_admin_username" {
  description = "Container Registry admin username."
  type        = string
}

variable "acr_admin_password" {
  description = "Container Registry admin password."
  type        = string
  sensitive   = true
}

variable "image_name" {
  description = "Docker image repository name in ACR."
  type        = string
}

variable "image_tag" {
  description = "Docker image tag to deploy."
  type        = string
}

variable "key_vault_secret_ids" {
  description = "Key Vault secret IDs keyed by Container App secret name."
  type        = map(string)
}

variable "secret_environment_variables" {
  description = "Container environment variable names mapped to app secret names."
  type        = map(string)
}

variable "tags" {
  description = "Tags applied to the Container App."
  type        = map(string)
}

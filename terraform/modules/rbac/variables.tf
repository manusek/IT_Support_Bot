variable "principal_id" {
  description = "Object ID of the GitHub Actions service principal."
  type        = string
}

variable "acr_id" {
  description = "Resource ID of the Container Registry to which images are pushed."
  type        = string
}

variable "container_app_id" {
  description = "Resource ID of the Container App deployed by the workflow."
  type        = string
}

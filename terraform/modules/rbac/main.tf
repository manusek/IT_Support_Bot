resource "azurerm_role_assignment" "acr_push" {
  scope                = var.acr_id
  role_definition_name = "AcrPush"
  principal_id         = var.principal_id
  principal_type       = "ServicePrincipal"
}

resource "azurerm_role_assignment" "container_app_contributor" {
  scope                = var.container_app_id
  role_definition_name = "Container Apps Contributor"
  principal_id         = var.principal_id
  principal_type       = "ServicePrincipal"
}

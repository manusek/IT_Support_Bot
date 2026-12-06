resource "azurerm_container_registry" "main" {
  name                          = lower(replace(var.name, "/[^a-z0-9]/", ""))
  resource_group_name           = var.resource_group_name
  location                      = var.location
  sku                           = "Basic"
  admin_enabled                 = true
  public_network_access_enabled = true
  tags                          = var.tags
}

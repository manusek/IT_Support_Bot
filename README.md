# IT Support Bot 🚑

An automated IT support assistant that integrates Slack (Socket Mode) with Jira Cloud — it helps report incidents, create service tickets, route access or software requests to the right teams or approvers, and track request status without leaving Slack.


---

## Key Features ✨

- 🔗 Slack (Socket Mode) ↔ Jira Cloud integration (jira.js + REST)
- 🧾 Ticket flows: slash commands, message shortcuts, modal forms
- 🔁 Automatic linking of Slack threads ↔ Jira issues (custom fields)
- 🐳 Container-ready: multi-stage Dockerfile, image runs as non-root
- ⚙️ CI/CD: GitHub Actions workflow for ACR → Container Apps
- 🔐 Security: recommended Key Vault + Container App secrets, non-root runtime
- 🩺 Health checks: HTTP endpoint (port 3000) for liveness/readiness

---

## Table of Contents 🧭

- [Architecture & Diagrams](#architecture--diagrams)
- [Key Features](#key-features-✨)
- [Repository Structure](#repository-structure)
- [Quick Start — Local](#quick-start---local-🚀)
- [Run in Container](#run-in-container-🐳)
- [CI/CD 🔁](#cicd-🔁)
- [Infrastructure as Code (Terraform) 🧱](#infrastructure-as-code-terraform-🧱)

---

## Architecture & Diagrams 🏗️

Two views below describe traffic flow and key components.

ASCII quick overview:

```
             Internet (Slack Socket Mode via WebSocket)
                          │
                          ▼
                       Bot (Node.js)
        ┌─────────────┬────┴────┬─────────────┐
        │             │         │             │
        ▼             ▼         ▼             ▼
     Jira API    Azure KeyVault  ACR       Monitoring
 (jira.js/REST)  (secrets)   (images)   (Log Analytics)
```

Mermaid flow (detailed ticket flow):

Mermaid flow (detailed ticket flow):

```mermaid
flowchart TD
  U["Slack User"] -->|"slash /it-help"| B["Bot (Socket Mode)"]
  B -->|"Create Jira Issue"| J["Jira Cloud API"]
  B -->|"Post to channel"| C["ITSUPPORT Channel"]
  B -->|"DM status"| U
  B -->|"Push image"| ACR["Azure Container Registry"]
  ACR -->|"pull"| CA["Azure Container Apps"]
  CA -->|"secrets"| KV["Key Vault"]
  CA -->|"logs"| LA["Log Analytics"]
```

Authorization flow (if using OAuth/Jira auth):

```mermaid
sequenceDiagram
  participant User as Slack User
  participant Bot as IT Support Bot
  participant Jira as Jira Cloud

  User->>Bot: /it-help (modal data)
  Bot->>Jira: POST /issue (create issue with custom fields)
  Jira-->>Bot: 201 Created + issueKey
  Bot-->>User: ephemeral/DM with link and status
```

---

## Repository Structure

- `bot/` — bot source code and Node.js project files
  - `bot/app.js` — entry point (Slack Bolt, Socket Mode) and HTTP health check
  - `bot/handlers/` — Slack handlers (slash commands, shortcuts, actions)
  - `bot/lib/` — Jira client and custom field definitions
  - `bot/lists/` — bot category and software lists
  - `bot/package.json`, `bot/package-lock.json` — Node.js dependencies
- `Dockerfile` — multi-stage image build and non-root runtime
- `.github/workflows/deploy.yml` — GitHub Actions build and deployment workflow
- `terraform/` — Azure infrastructure configuration and modules
- `.gitignore`, `.dockerignore`, `README.md`, `CLAUDE.md` — repository-level files

---

## Quick Start — Local 🚀

1. Copy environment variables into `bot/.env` (DO NOT commit `.env`).
2. Enter the bot directory and install dependencies:

```bash
cd bot
npm ci
```

3. Run the bot:

```bash
node app.js
```

Example `.env` (do not store real secrets in the repo):

```
SLACK_BOT_TOKEN=xoxb-...
SLACK_APP_TOKEN=xapp-...
SLACK_SIGNING_SECRET=...
JIRA_HOST=https://your-org.atlassian.net
JIRA_EMAIL=you@example.com
JIRA_API_TOKEN=...
ITSUPPORT_CHANNEL_ID=C01234567
MANAGERS_CHANNEL_ID=C07654321
```

Socket Mode does not require a public HTTP endpoint — it uses a WebSocket connection.

---

## Run in Container (local) 🐳

- Build:

```bash
docker build -t it-support-bot:local .
```

- Run:

```bash
docker run --rm -p 3000:3000 \
  -e SLACK_BOT_TOKEN="..." \
  -e SLACK_APP_TOKEN="..." \
  -e SLACK_SIGNING_SECRET="..." \
  -e JIRA_HOST="https://..." \
  -e JIRA_EMAIL="..." \
  -e JIRA_API_TOKEN="..." \
  -e ITSUPPORT_CHANNEL_ID="..." it-support-bot:local
```

---

## CI/CD 🔁

The workflow (`.github/workflows/deploy.yml`) runs on pushes to `main` and can
also be started manually. It:

- Builds the image using `Dockerfile` and pushes the commit SHA and `latest` tags to ACR
- Updates the Azure Container App to the image tagged with the commit SHA and sets ingress to port 3000
- Authenticates to Azure with OIDC and does not require a client secret

On the first Terraform apply, the Container App starts with Microsoft's public
Container Apps Hello World image on port 80. Terraform then leaves the image and
ingress port to the deployment workflow, which replaces them after pushing the
bot image to ACR.

### Configure GitHub Actions OIDC in Entra ID

1. In the Azure portal, open **Microsoft Entra ID → App registrations → New
   registration**. Create a single-tenant app, for example
   `github-actions-it-support-bot`. Record its **Application (client) ID** and
   **Directory (tenant) ID**. The app registration creates the corresponding
   service principal (enterprise application) in this tenant.
2. Open the app registration and go to **Certificates & secrets → Federated
   credentials → Add credential**. Choose **GitHub Actions deploying Azure
   resources**, then enter:
   - Organization or user: `manusek`
   - Organization ID: `128842499`
   - Repository: `IT_Support_Bot`
   - Repository ID: `1339322558`
   - Entity type: **Branch**
   - Branch: `main`

   GitHub Actions uses immutable owner and repository IDs in its OIDC subject.
   The resulting subject must be
   `repo:manusek@128842499/IT_Support_Bot@1339322558:ref:refs/heads/main`,
   issuer `https://token.actions.githubusercontent.com`, and audience
   `api://AzureADTokenExchange`.
3. Give the service principal Azure RBAC permissions. The Terraform RBAC module
   assigns `AcrPush` on ACR and `Container Apps Contributor` on the Container
   App. Set `github_actions_principal_id` in `terraform.tfvars` to the service
   principal's **Object ID** (not the client ID), for example:

   ```powershell
   az ad sp show --id <application-client-id> --query id -o tsv
   ```

   The identity running Terraform must be allowed to create role assignments.
4. In the GitHub repository, open **Settings → Secrets and variables → Actions
   → Variables** and add these repository variables:
   - `AZURE_CLIENT_ID` — Application (client) ID from step 1
   - `AZURE_TENANT_ID` — Directory (tenant) ID from step 1
   - `AZURE_SUBSCRIPTION_ID` — ID of the subscription containing ACR and the
     Container App
5. Run the workflow from the `main` branch. Its OIDC trust is restricted to that
   branch. No `AZURE_CREDENTIALS` secret or client secret is needed.

The Azure resources and remote Terraform state were previously deleted. Recreate
the state backend and deploy the infrastructure before running this workflow; it
expects the ACR and Container App named in `.github/workflows/deploy.yml` to exist.

---

## Infrastructure as Code (Terraform) 🧱

The root Terraform configuration in `terraform/` wires together reusable modules:
- `modules/rg/` — Resource Group
- `modules/log-analytics/` — Log Analytics workspace
- `modules/acr/` — Azure Container Registry
- `modules/key-vault/` — Key Vault and application secrets
- `modules/container-app-environment/` — Container Apps environment
- `modules/container-app/` — Container App and its Key Vault access policy
- `modules/rbac/` — ACR push and Container App deployment roles for GitHub Actions

The root `main.tf` calls these modules; `variables.tf`, `outputs.tf`, and `versions.tf`
define the root interface and provider configuration. Each module has its own
`main.tf`, `variables.tf`, and `outputs.tf`.

### Remote Terraform state (Azure Blob Storage)

Terraform state is stored in a dedicated Azure Storage blob container. Create these
resources before initializing Terraform:

- A dedicated resource group (for example, `rg-it-support-bot-tfstate`)
- A StorageV2 storage account with a globally unique, lowercase name
- A private blob container (for example, `tfstate`)

The identity running Terraform also needs the **Storage Blob Data Contributor**
role on the storage account or container. The backend uses Azure CLI authentication
and Microsoft Entra ID; log in with `az login` and set the intended subscription
with `az account set --subscription <subscription-id>`.

Example resource creation commands (replace the storage account name with a unique
name):

```powershell
az group create --name rg-it-support-bot-tfstate --location germanywestcentral
az storage account create --name <unique-storage-account-name> --resource-group rg-it-support-bot-tfstate --location germanywestcentral --sku Standard_LRS --kind StorageV2 --min-tls-version TLS1_2 --allow-blob-public-access false
az storage container create --name tfstate --account-name <unique-storage-account-name> --auth-mode login
```

Copy `terraform/backend.hcl.example` to `terraform/backend.hcl` and set the actual
storage account name and subscription ID. The local file is gitignored. If a local
Terraform state exists, migrate it to Azure on the first initialization:

```powershell
cd terraform
Copy-Item backend.hcl.example backend.hcl
terraform init -backend-config=backend.hcl -migrate-state
```

Review the prompt and confirm the migration. If there is no local state, initialize
the empty remote backend without `-migrate-state`. On later initializations
(including other machines), use `terraform init -backend-config=backend.hcl` to load
the existing remote state. Do not delete a local state until the remote state has
been verified.

Terraform assigns `AcrPush` on the registry and `Container Apps Contributor` on
the app to the GitHub Actions service principal. Set `github_actions_principal_id`
to that service principal's object ID in `terraform.tfvars` (get it with
`az ad sp show --id <client-id> --query id -o tsv`). The identity used to run
Terraform must be allowed to create Azure role assignments.

Quick start:

```powershell
cd terraform
# copy example vars
Copy-Item terraform.tfvars.example terraform.tfvars
Copy-Item backend.hcl.example backend.hcl
# The old state was deleted, so initialize a fresh remote backend.
terraform init -backend-config=backend.hcl
terraform plan
terraform apply
```

After Terraform finishes, push to `main` or run the workflow manually to build
and push the bot image and update the Container App.

---

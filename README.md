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
- Updates the Azure Container App to the image tagged with the commit SHA
- Requires an `AZURE_CREDENTIALS` GitHub Actions secret containing the same service principal credentials used for `github_actions_principal_id`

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

Terraform assigns `AcrPush` on the registry and `Container Apps Contributor` on
the app to the GitHub Actions service principal. Set `github_actions_principal_id`
to that service principal's object ID in `terraform.tfvars` (get it with
`az ad sp show --id <client-id> --query id -o tsv`). The identity used to run
Terraform must be allowed to create Azure role assignments.

Quick start:

```bash
cd terraform
# copy example vars
Copy-Item terraform.tfvars.example terraform.tfvars
terraform init
terraform plan
terraform apply
```

---

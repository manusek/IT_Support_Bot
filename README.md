# IT Support Bot 🚑

An automated IT support assistant that integrates Slack (Socket Mode) with Jira Cloud — it helps report incidents, create service tickets, route access or software requests to the right teams or approvers, and track request status without leaving Slack.


---

## Key Features ✨

- 🔗 Slack (Socket Mode) ↔ Jira Cloud integration (jira.js + REST)
- 🧾 Ticket flows: slash commands, message shortcuts, modal forms
- 🔁 Automatic linking of Slack threads ↔ Jira issues (custom fields)
- 🐳 Container-ready: multi-stage Dockerfile, image runs as non-root
- ⚙️ CI/CD: example Azure DevOps pipeline (ACR → Container Apps)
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

```mermaid
flowchart TD
  U[Slack User] -->|slash /it-help| B[Bot (Socket Mode)]
  B -->|Create Jira Issue| J[Jira Cloud API]
  B -->|Post to channel| C[ITSUPPORT Channel]
  B -->|DM status| U
  B -->|Push image| ACR[Azure Container Registry]
  ACR -->|pull| CA[Azure Container Apps]
  CA -->|secrets| KV[Key Vault]
  CA -->|logs| LA[Log Analytics]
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

Note: Mermaid diagrams render on GitHub/GitLab; in other viewers they may remain as text.

---

## Repository Structure

- [app.js] — entry point (Slack Bolt, Socket Mode) + small HTTP server on port 3000 for health checks
- [Dockerfile] — multi-stage build and non-root runtime
- [azure-pipelines.yml] — example CI/CD pipeline
- handlers/ — Slack handlers (slash commands, shortcuts, actions)
  - handlers/itHelp.js — `/it-help` flow
  - handlers/softwareRequest.js — `/software-request` approval flow
  - handlers/threadSync.js — thread → Jira comment sync
  - handlers/* — other handlers
- lib/jira.js — Jira client and custom field definitions (CF.slack_thread_ts, CF.slack_channel_id, ...)
- terraform/ — example Terraform configuration for Azure deployment

---

## Quick Start — Local 🚀

1. Copy environment variables into a local `.env` file (DO NOT commit `.env`).
2. Install dependencies: `npm ci`
3. Run:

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

The pipeline (`[azure-pipelines.yml]`) should:

- Build and push the image to ACR
- Update the Azure Container App image: `az containerapp update --image <acr>/<image>:<tag>`
- Store secrets and credentials securely (Azure DevOps variable groups / Key Vault)

---

## Infrastructure as Code (Terraform) 🧱

Files in the `terraform/` folder:
- `versions.tf`, `variables.tf`, `main.tf`, `outputs.tf`, `terraform.tfvars.example`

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

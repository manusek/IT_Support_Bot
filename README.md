# IT Support Bot

IT Support Bot is an automated IT support assistant that integrates Slack (Socket Mode) with Jira Cloud. The bot enables users to report issues, create service tickets, route access or software requests to the correct teams or approvers, and track the status of requests without leaving Slack. It replaces manual ticket handoffs between Slack and Jira, reducing response times, minimizing human error, and keeping a consolidated history of interactions.

This repository contains a production-ready Node.js implementation using Slack Bolt (Socket Mode) and the Jira Cloud REST API. The application is designed to run in a container with health checks, environment-based configuration, and deployment to Azure Container Apps. It is especially useful for IT teams that want to centralize ticket handling and accelerate approval and escalation flows.

---

## Key points

- Containerization: multi-stage Dockerfile producing a minimal production runtime image that runs as a non-root user. See [Dockerfile].
- CI/CD: example Azure DevOps pipeline that builds the Docker image and deploys to Azure Container Apps (ACR → Container App). See [azure-pipelines.yml].
- Secrets: stored in Azure (Key Vault / Container App secrets). The pipeline does not contain secrets.
- Health checks / readiness: the app exposes a simple HTTP endpoint on port 3000 for probes (liveness/readiness).
- Minimal runtime: Node 22-alpine, production dependencies installed with `npm ci --omit=dev` in the deps stage.
- Non-root runtime: the container runs as a dedicated low-privilege user for improved security.

---

## Repository contents

- app.js — entry point (Slack Bolt in Socket Mode). Also runs a small HTTP server on port 3000 used for health checks.
- Dockerfile — multi-stage build and minimal runtime image.
- azure-pipelines.yml — example CI/CD pipeline for ACR + Container Apps.
- handlers/ — Slack handlers (slash commands, shortcuts, actions):
  - handlers/itHelp.js — `/it-help` flow
  - handlers/softwareRequest.js — `/software-request` with approval flow
  - handlers/threadSync.js — thread → Jira comment synchronization
  - handlers/messageShortcut.js — message shortcut "Create IT Ticket"
  - handlers/channelPrompt.js — ephemeral prompt on new messages
- lib/jira.js — Jira client (jira.js) and helpers
- lists/ — JSON lists used in modals (categories, software list)

---

## Architecture

1. Slack (Socket Mode) ↔ Bot (Node.js) — no public HTTP endpoint required for Slack events.
2. The bot uses `jira.js` and direct REST calls to Jira for certain operations.
3. Tickets posted by the bot include custom Jira fields that link Slack threads ↔ Jira issues (`slack_thread_ts`, `slack_channel_id`, etc.), keeping full context.
4. CI (Azure Pipelines) builds and pushes a Docker image to ACR and updates the Container App image with `az containerapp update --image <acrLoginServer>/<image>:<tag>`.

Simple diagram: Slack <--> Bot (Socket Mode) --> Jira API
                                      |
                                      --> ACR image (CI) -> Azure Container Apps (Deploy)

---

## Local development

1. Copy environment variables into a local `.env` file (do NOT commit `.env`).
2. Install dependencies: `npm ci`
3. Run locally: `node app.js`

Example `.env` file:

```
SLACK_BOT_TOKEN=xoxb-...
SLACK_APP_TOKEN=xapp-...
SLACK_SIGNING_SECRET=...
JIRA_HOST=https://your-org.atlassian.net
JIRA_EMAIL=you@example.com
JIRA_API_TOKEN=...
JIRA_BROWSE_URL=https://your-org.atlassian.net
ITSUPPORT_CHANNEL_ID=C01234567
MANAGERS_CHANNEL_ID=C07654321
```

Note: Local development requires valid Slack tokens and access to the Jira instance. Socket Mode does not require a public HTTP endpoint.

---

## Build and run in a container (local)

- Build the image:

```
docker build -t it-support-bot:local .
```

- Run with environment variables (example):

```
docker run --rm \
  -e SLACK_BOT_TOKEN="..." \
  -e SLACK_APP_TOKEN="..." \
  -e SLACK_SIGNING_SECRET="..." \
  -e JIRA_HOST="https://..." \
  -e JIRA_EMAIL="..." \
  -e JIRA_API_TOKEN="..." \
  -e ITSUPPORT_CHANNEL_ID="..." \
  -p 3000:3000 it-support-bot:local
```

---

## CI/CD

Pipeline overview:

- Build: use the Docker@2 task (buildAndPush) to build and push the image to ACR with tags `$(Build.BuildId)` and `latest`.
- Deploy: use AzureCLI@2 to update the Container App image: `az containerapp update --image <acrLoginServer>/$(imageName):$(tag)`.

---

## Infrastructure as Code (Terraform)

This repository includes an example Terraform configuration in the `terraform/` folder. The configuration provisions the basic Azure resources required to run the bot:

- Resource Group
- Log Analytics Workspace (for Container Apps)
- Azure Container Registry (ACR)
- Azure Container Apps Environment
- Azure Key Vault (to store secrets)
- Azure Container App for the bot (including ACR access and secret mappings to environment variables)

Files in the `terraform/` folder:
- `versions.tf` — Terraform and provider settings
- `variables.tf` — input variable declarations
- `main.tf` — main resources and Container App configuration
- `outputs.tf` — useful outputs after deployment
- `terraform.tfvars.example` — example variable values (does not contain real secrets)

Quick start:

1. Change to the terraform directory:
   cd terraform
2. Copy the example variables and edit the values (especially tokens and resource names):
   Copy-Item terraform.tfvars.example terraform.tfvars
   (on Linux/macOS: cp terraform.tfvars.example terraform.tfvars)
3. Initialize and preview the plan:
   terraform init
   terraform plan
4. Apply the configuration:
   terraform apply

Notes and limitations:
- ACR and Key Vault names must be globally unique in Azure — choose appropriate names in `terraform.tfvars`.
- Secrets (Slack tokens, Jira API token) should be provided via secure mechanisms (CI variables, Key Vault). Do not commit real secrets to the repository.
- The provided Terraform configuration is an example for a quick start. For production use, consider adding RBAC, managed identity role assignments, network restrictions (VNet/private endpoints), and Key Vault access policies.

If you want, the configuration can be extended with:
- role assignments and managed identity permissions,
- Key Vault integration with system-assigned identity and tight access policies,
- private networking (Private Endpoint / VNet),
- an automated pipeline that builds the image, pushes to ACR and runs Terraform.

---

## Security and secret management

- Secrets (Slack tokens, Jira API token) are not baked into the image or stored in the repo. Use Azure Key Vault and Container App secrets.
- The CI pipeline should use service connections (Docker Registry, Azure Resource Manager) stored securely in your CI system.
- The container runs as a non-root user — see [Dockerfile].

---

## Additional technical notes

- Node.js: CommonJS (`type: commonjs` in package.json)
- Main dependencies: `@slack/bolt`, `jira.js`, `dotenv` (see [package.json])
- Slack ↔ Jira linking: custom Jira fields are defined in [lib/jira.js] (CF.slack_thread_ts, CF.slack_channel_id, etc.)

---

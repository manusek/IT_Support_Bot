# IT Support Bot 🚑

Automatyczny bot wsparcia IT integrujący Slack (Socket Mode) z Jira Cloud — ułatwia zgłaszanie incydentów, tworzenie ticketów, kierowanie próśb o dostęp/oprogramowanie do właściwych osób oraz śledzenie statusu bez wychodzenia ze Slacka.


## Najważniejsze cechy ✨

- 🔗 Integracja Slack (Socket Mode) ↔ Jira Cloud (jira.js + REST)
- 🧾 Flow zgłoszeń: slash-commands, message shortcuts, modalne formularze
- 🔁 Automatyczne powiązanie wątku Slack ↔ issue Jira (pola niestandardowe)
- 🐳 Container-ready: wieloetapowy Dockerfile, obraz uruchamiany jako non-root
- ⚙️ CI/CD: pipeline Azure DevOps (ACR → Container Apps)
- 🔐 Bezpieczeństwo: zalecane Key Vault + Container App secrets, non-root runtime
- 🩺 Health checks: endpoint HTTP (port 3000) do liveness/readiness

---

## Spis treści 🧭

- [Architektura i diagramy](#architektura-i-diagramy)
- [Funkcje](#najważniejsze-cechy)
- [Struktura repozytorium](#struktura-repozytorium)
- [Szybki start — lokalnie](#szybki-start--lokalnie)
- [Uruchomienie w kontenerze](#uruchomienie-w-kontenerze)
- [CI/CD](#cicd)
- [Infrastructure as Code (Terraform)](#infrastructure-as-code-terraform)

---

## Architektura i diagramy 🏗️

Poniżej dwa widoki opisujące przepływ ruchu i kluczowe komponenty.

ASCII diagram (szybki przegląd):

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

Mermaid flow (szczegółowy przepływ zgłoszeń):

```mermaid
flowchart TD
  U[Użytkownik w Slack] -->|slash /it-help| B[Bot (Socket Mode)]
  B -->|Create Jira Issue| J[Jira Cloud API]
  B -->|Post to channel| C[ITSUPPORT Channel]
  B -->|DM status| U
  B -->|Push image| ACR[Azure Container Registry]
  ACR -->|pull| CA[Azure Container Apps]
  CA -->|secrets| KV[Key Vault]
  CA -->|logs| LA[Log Analytics]
```

Diagram ruchu autoryzacji (jeżeli wykorzystujesz OAuth/Jira auth):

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

## Struktura repozytorium

- [app.js](D:/Repos/IT_Support_Bot.worktrees/update-readme-formatting-and-diagrams/app.js) — punkt wejścia (Slack Bolt, Socket Mode) + prosty HTTP serwer na porcie 3000 (health checks)
- [Dockerfile](D:/Repos/IT_Support_Bot.worktrees/update-readme-formatting-and-diagrams/Dockerfile) — wieloetapowy build, non-root runtime
- [azure-pipelines.yml](D:/Repos/IT_Support_Bot.worktrees/update-readme-formatting-and-diagrams/azure-pipelines.yml) — pipeline CI/CD
- handlers/ — logika Slack (slash commands, shortcuts, actions)
  - handlers/itHelp.js — flow `/it-help`
  - handlers/softwareRequest.js — `/software-request` z flow akceptacji
  - handlers/threadSync.js — synchronizacja wątków → komentarze w Jira
  - handlers/* — inne handlery
- lib/jira.js — klient Jira i definicje pól niestandardowych (CF.slack_thread_ts, CF.slack_channel_id, ...)
- terraform/ —  konfiguracja Terraform do wdrożenia w Azure

---

## Szybki start — lokalnie 🚀

1. Skopiuj zmienne środowiskowe do lokalnego pliku `.env` (NIE commituj go).
2. Zainstaluj zależności: `npm ci`
3. Uruchom:

```bash
node app.js
```

Przykładowy `.env` (nie przechowuj prawdziwych sekretów w repo):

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

Socket Mode nie wymaga publicznego endpointu dla Slacka — korzysta z WebSocket.

---

## Uruchomienie w kontenerze (lokalnie) 🐳

- Build:

```bash
docker build -t it-support-bot:local .
```

- Uruchom:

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

Pipeline (`[azure-pipelines.yml]) powinien:
- Budować i pushować obraz do ACR
- Aktualizować Azure Container App (`az containerapp update --image <acr>/<image>:<tag>`)
- Przechowywać sekrety i poświadczenia w bezpieczny sposób (Azure DevOps variable groups / Key Vault)



---

## Infrastructure as Code (Terraform) 🧱

Pliki w folderze `terraform/`:
- `versions.tf`, `variables.tf`, `main.tf`, `outputs.tf`, `terraform.tfvars.example`

Szybki przegląd:

```bash
cd terraform
# skopiuj przykład zmiennych
Copy-Item terraform.tfvars.example terraform.tfvars
terraform init
terraform plan
terraform apply
```




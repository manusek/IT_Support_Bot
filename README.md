# IT Support Bot

A Slack bot that integrates with Jira Cloud to manage IT support tickets and software approval workflows. Built with Node.js using Slack Socket Mode — no webhooks or public URL required. A minimal HTTP server runs on port 3000 solely to serve container health probes.

---

## Features

### `/it-help` — IT Support Tickets
- Opens a modal form (subject, category, priority, description)
- Creates a Jira ticket (`Support Request` or `Access Request` for access category)
- Posts to `#itsupport` channel with formatted message
- DMs the reporter with the Jira ticket link
- Assigns the Jira ticket to the reporter automatically
- Thread replies in `#itsupport` sync to Jira as comments

### `/software-request` — Software Approval Workflow
- Opens a modal form (software name from a predefined list, justification, approving manager)
- Software list is configurable via `lists/software-list.json`
- Manager dropdown is restricted to members of the `#managers` channel
- Creates a `Software Request` Jira ticket, sets status to `Waiting for Confirmation`
- Posts to `#itsupport` channel
- DMs the approving manager with interactive **Approve / Deny / Ask Question** buttons
- On decision: transitions Jira ticket to `Approved` or `Denied`, notifies reporter via DM
- Ask Question: adds question as Jira comment, DMs reporter to reply in `#itsupport` thread

### Channel Prompt
- When a user posts a message in `#itsupport`, the bot sends them a private (ephemeral) prompt
- Prompt offers: **Create IT ticket**, **Software request**, or **No thanks**
- The prompt disappears only after a ticket is submitted or dismissed — cancelling the modal keeps it visible

### Message Shortcut — "Create IT Ticket"
- Right-click any message in `#itsupport` → More actions → **Create IT Ticket**
- Message text auto-populates the description field
- Restricted to `#itsupport` only — shows an error modal in other channels

### Bidirectional Slack ↔ Jira Sync
- **Slack → Jira**: thread replies in `#itsupport` are added as Jira comments (prefixed `[Slack: @name]`)
- **Jira → Slack**: Jira Automation rules push comment and status change notifications back to the Slack thread
- Echo loop prevention: Slack-originated comments are tagged and filtered out by Jira Automation

---

## Project Structure

```
app.js                      # Entry point
lists/
  category-list.json        # Category options for /it-help and message shortcut
  software-list.json        # Software options for /software-request
lib/
  jira.js                   # Jira client, custom field constants, shared helpers
handlers/
  itHelp.js                 # /it-help command + view submission
  softwareRequest.js        # /software-request command + view + approve/deny/ask
  threadSync.js             # Thread → Jira comment sync
  messageShortcut.js        # "Create IT Ticket" message shortcut
  channelPrompt.js          # Ephemeral prompt on new messages + button actions
```

---

## Editing Lists (No Code Changes Required)

All dropdown options that users see in modals are stored in JSON files inside `lists/`. To update them, edit the file and redeploy — no code changes needed.

### `lists/software-list.json`
Controls the software dropdown in `/software-request`. Plain array of strings.

```json
[
  "Figma",
  "GitHub Copilot",
  "Adobe Creative Cloud"
]
```

- To **add** software: add a new string to the array
- To **remove** software: delete the line
- To **reorder**: move lines up or down
- The **"Other"** option is always appended automatically — do not add it here

### `lists/category-list.json`
Controls the category dropdown in `/it-help` and the message shortcut. Array of objects with `label` (shown to user) and `value` (sent to Jira as a label).

```json
[
  { "label": "Hardware", "value": "hardware" },
  { "label": "Network", "value": "network" }
]
```

- The `value` is used as a Jira label — use lowercase, no spaces
- To add a category: add a new object with both `label` and `value`

> After editing any list file, redeploy the bot for changes to take effect.



---

## Deployment — Azure Container Apps

### CI/CD Pipeline

The pipeline (`azure-pipelines.yml`) triggers automatically on push to `main` or `develop`:

1. **Build** — builds the Docker image and pushes to Azure Container Registry (ACR) tagged with the build ID and `latest`
2. **Deploy** — updates the Container App to the new image revision

### Secrets

Environment variables are stored as **secrets** in the Container App — never in the pipeline or Docker image.

To update a secret:
1. **Azure Portal** → Container App → **Secrets** → update the value
2. **Revisions** → **Create new revision** to restart with the updated secret (secret changes do not auto-restart the container)

### Health Probes

The bot exposes port **3000** for health probes only (`GET /` → `200 ok`). Configure in Azure Portal → Container App → **Health probes**:

| Probe | Protocol | Port | Path |
|---|---|---|---|
| Startup | HTTP | 3000 | `/` |
| Liveness | HTTP | 3000 | `/` |



---

## Slack App Configuration

### OAuth Scopes (Bot Token)
| Scope | Purpose |
|---|---|
| `chat:write` | Post messages |
| `commands` | Slash commands |
| `users:read` | Look up user info |
| `users:read.email` | Look up user email for Jira mapping |
| `channels:history` | Read channel messages |
| `channels:read` | Read channel member lists |
| `groups:read` | Read private channel members (`#managers`) |
| `im:history` | Read DM history |
| `im:write` | Send DMs |

### Slash Commands
| Command | Description |
|---|---|
| `/it-help` | Submit an IT support request |
| `/software-request` | Request software approval |

### Message Shortcut
| Field | Value |
|---|---|
| Name | `Create IT Ticket` |
| Callback ID | `create_it_ticket` |
| Where | On messages |

### Event Subscriptions (Bot Events)
| Event | Purpose |
|---|---|
| `message.channels` | Trigger channel prompt on new messages in `#itsupport` |

---

## Jira Configuration

### Custom Fields
| Field | ID |
|---|---|
| `slack_thread_ts` | `customfield_10870` |
| `slack_channel_id` | `customfield_10871` |
| `reporter_email` | `customfield_10872` |
| `reporter_slack_id` | `customfield_10873` |
| `source_channel` | `customfield_10874` |

### Required Issue Types (ITSUP project)
- `Support Request`
- `Access Request`
- `Software Request`

### Required Workflow Statuses (Software Request)
- `Waiting for Confirmation`
- `Approved`
- `Denied`

### Jira Automation Rules

**1. Jira comment → Slack thread**
- Trigger: Work item commented
- Conditions: `customfield_10870` is not empty, `customfield_10871` is not empty, comment does NOT contain `[Slack:`
- Action: POST `https://slack.com/api/chat.postMessage`

**2. Status change → Slack thread**
- Trigger: Issue transitioned
- Conditions: `customfield_10870` is not empty, `customfield_10871` is not empty
- Action: POST `https://slack.com/api/chat.postMessage`

**3. New ticket → #it-team**
- Trigger: Issue created
- Action: POST `https://slack.com/api/chat.postMessage` to `#it-team` channel

---

## Channels

| Channel | Purpose |
|---|---|
| `#itsupport` | All ticket notifications, public thread sync, channel prompt |
| `#managers` | Members appear as approver options in `/software-request` |
| `#it-team` | Private IT team notifications for new tickets |


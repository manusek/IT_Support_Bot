# IT Support Bot

A Slack bot that integrates with Jira Cloud to manage IT support tickets and software approval workflows. Built with Node.js using Slack Socket Mode — no webhooks or public URL required. A minimal HTTP server runs on port 3000 solely to serve container health probes.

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
  priority-list.json        # Priority options for /it-help and message shortcut
  software-list.json        # Software options for /software-request
lib/
  jira.js                   # Jira client, custom field constants, shared helpers
handlers/
  itHelp.js                 # /it-help command + view submission
  softwareRequest.js        # /software-request command + view + approve/deny/ask
  threadSync.js             # Thread → Jira comment sync
  messageShortcut.js        # "Create IT Ticket" message shortcut
```

---

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Environment variables
Create a `.env` file:

```env
SLACK_BOT_TOKEN=xoxb-...
SLACK_APP_TOKEN=xapp-...
SLACK_SIGNING_SECRET=...
JIRA_HOST=https://your-org.atlassian.net
JIRA_EMAIL=your-email@example.com
JIRA_API_TOKEN=...
ITSUPPORT_CHANNEL_ID=C0XXXXXXXXX
MANAGERS_CHANNEL_ID=C0XXXXXXXXX
```

### 3. Run
```bash
node app.js
```

---

## Container Deployment

The bot exposes port **3000** for container health probes (`GET /` → `200 ok`). Configure your liveness and startup probes to target HTTP port 3000. No inbound traffic is needed for the bot itself — all Slack communication goes outbound via WebSocket.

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
| `channels:read` | Read channel members |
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
| `#itsupport` | All ticket notifications, public thread sync |
| `#managers` | Members appear as approver options in `/software-request` |
| `#it-team` | Private IT team notifications for new tickets |

---

## Tech Stack

- [Slack Bolt for Node.js](https://slack.dev/bolt-js/) — Socket Mode (WebSocket, no public URL required)
- [jira.js](https://github.com/mrrefactoring/jira.js) — Jira Cloud REST API v3
- [dotenv](https://github.com/motdotla/dotenv)

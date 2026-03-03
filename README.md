# IT Support Bot

A Slack bot that creates Jira tickets and manages software approval workflows directly from Slack.

## Features

- **`/it-help`** — Submit an IT support ticket (Hardware, Software, Access, Network, Other). Creates a Jira issue in the `ITSUP` project, posts it to the IT support channel, and DMs the reporter a link.
- **`/software-request`** — Request software approval. Notifies the selected manager via DM with Approve/Deny buttons and updates the reporter with the outcome.
- **Thread sync** — Replies to ticket threads in the IT support channel are automatically added as comments on the linked Jira issue.

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Create a `.env` file in the project root:

```env
SLACK_BOT_TOKEN=xoxb-...
SLACK_APP_TOKEN=xapp-...
SLACK_SIGNING_SECRET=...
JIRA_HOST=https://your-org.atlassian.net
JIRA_EMAIL=your-email@example.com
JIRA_API_TOKEN=...
ITSUPPORT_CHANNEL_ID=C...
```

### 3. Slack app configuration

In your [Slack app settings](https://api.slack.com/apps):

- **Socket Mode** — enable it and generate an App-Level Token (`xapp-...`) with the `connections:write` scope
- **Slash Commands** — register `/it-help` and `/software-request`
- **Interactivity** — enable to support modals and button actions
- **OAuth Scopes** (Bot Token) — `chat:write`, `commands`, `users:read`, `users:read.email`, `channels:history`

### 4. Jira configuration

The bot uses Jira project key `ITSUP` with issue type `Support Request`. Five custom fields must exist on your Jira instance and their IDs must match the `CF` constant in `app.js`:

| Field | Custom Field ID |
|---|---|
| Slack Thread TS | `customfield_10870` |
| Slack Channel ID | `customfield_10871` |
| Reporter Email | `customfield_10872` |
| Reporter Slack ID | `customfield_10873` |
| Source Channel | `customfield_10874` |

If your instance uses different IDs, update the `CF` object at the top of `app.js`.

### 5. Run

```bash
node app.js
```

## Tech stack

- [Slack Bolt for Node.js](https://slack.dev/bolt-js/) — Socket Mode (WebSocket, no public URL required)
- [jira.js](https://github.com/mrrefactoring/jira.js) — Jira Cloud REST API v3
- [dotenv](https://github.com/motdotla/dotenv)

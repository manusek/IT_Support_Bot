# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Install dependencies
npm --prefix bot install

# Run the bot
node bot/app.js
```

There are no tests implemented (`npm test` exits with an error by default).

## Architecture

A Node.js Slack bot in `bot/` that integrates Slack with Jira Cloud to manage IT support tickets and software approval workflows.

**Runtime:** Slack Socket Mode (WebSocket) — no HTTP server or webhooks needed.

### Key dependencies
- `@slack/bolt` — Slack app framework (Socket Mode)
- `jira.js` — Jira Cloud REST API v3 SDK
- `dotenv` — environment config

### Core flows

1. **IT Help Ticket (`/it-help`)** — opens a Slack modal → creates a Jira issue in the `ITSUP` project → posts to the IT support channel → DMs the reporter.

2. **Software Request (`/software-request`)** — opens a Slack modal → posts to support channel + DMs the approving manager → manager clicks Approve/Deny buttons → reporter is notified of the decision.

3. **Thread-to-Jira comment sync** — listens for new messages posted in threads inside the IT support channel → finds the linked Jira issue via a JQL query on `slack_thread_ts` → adds the message as a Jira comment.

### Slack ↔ Jira linking

Issues are linked to Slack threads through five custom Jira fields hardcoded in `bot/lib/jira.js`:

```js
const CF = {
  slack_thread_ts:  'customfield_10870',
  slack_channel_id: 'customfield_10871',
  reporter_email:   'customfield_10872',
  reporter_slack_id:'customfield_10873',
  source_channel:   'customfield_10874',
};
```

When a ticket is created, these fields are populated. The thread sync listener queries Jira with `cf[10870] = "<thread_ts>"` to match incoming Slack messages to the correct issue.

### Required environment variables (`.env`)

| Variable | Purpose |
|---|---|
| `SLACK_BOT_TOKEN` | Bot token (`xoxb-...`) |
| `SLACK_APP_TOKEN` | Socket Mode token (`xapp-...`) |
| `SLACK_SIGNING_SECRET` | Request signing secret |
| `JIRA_HOST` | Jira instance URL (e.g. `https://your-org.atlassian.net`) |
| `JIRA_EMAIL` | Jira account email |
| `JIRA_API_TOKEN` | Jira API token |
| `ITSUPPORT_CHANNEL_ID` | Slack channel ID where tickets are posted |

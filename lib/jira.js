const { Version3Client } = require('jira.js');

const jira = new Version3Client({
  host: process.env.JIRA_HOST,
  authentication: {
    basic: {
      email: process.env.JIRA_EMAIL,
      apiToken: process.env.JIRA_API_TOKEN,
    },
  },
});

const CF = {
  slack_thread_ts:  'customfield_10870',
  slack_channel_id: 'customfield_10871',
  reporter_email:   'customfield_10872',
  reporter_slack_id:'customfield_10873',
  source_channel:   'customfield_10874',
};

function docText(text) {
  return {
    type: 'doc',
    version: 1,
    content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
  };
}

function jiraAuthHeader() {
  return `Basic ${Buffer.from(`${process.env.JIRA_EMAIL}:${process.env.JIRA_API_TOKEN}`).toString('base64')}`;
}

async function addComment(issueKey, text) {
  const auth = jiraAuthHeader();
  await fetch(`${process.env.JIRA_HOST}/rest/api/3/issue/${issueKey}/comment`, {
    method: 'POST',
    headers: { 'Authorization': auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({ body: docText(text) }),
  });
}

async function getJiraAccountId(email) {
  const users = await jira.userSearch.findUsers({ query: email });
  const user = users.find(u => u.emailAddress?.toLowerCase() === email.toLowerCase());
  return user?.accountId || null;
}

async function transitionIssue(issueKey, transitionName) {
  const { transitions } = await jira.issues.getTransitions({ issueIdOrKey: issueKey });
  const t = transitions.find(t => t.name.toLowerCase() === transitionName.toLowerCase());
  if (t) {
    await jira.issues.doTransition({ issueIdOrKey: issueKey, transition: { id: t.id } });
  } else {
    console.warn(`⚠️  Transition "${transitionName}" not found on ${issueKey}. Available: ${transitions.map(t => t.name).join(', ')}`);
  }
}

async function updateThreadFields(issueKey, ts, channel) {
  await jira.issues.editIssue({
    issueIdOrKey: issueKey,
    fields: {
      [CF.slack_thread_ts]:  ts,
      [CF.slack_channel_id]: channel,
    },
  });
}

module.exports = { jira, CF, docText, jiraAuthHeader, addComment, updateThreadFields, transitionIssue, getJiraAccountId };

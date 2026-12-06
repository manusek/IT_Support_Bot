const { docText } = require('../lib/jira');

module.exports = (app) => {
  app.message(async ({ message, client }) => {
    if (message.bot_id || !message.thread_ts) return;
    if (message.channel !== process.env.ITSUPPORT_CHANNEL_ID) return;

    try {
      const jql = `project = ITSUP AND cf[10870] = "${message.thread_ts}"`;
      const auth = `Bearer ${process.env.JIRA_API_TOKEN}`;

      const searchResponse = await fetch(`${process.env.JIRA_HOST}/rest/api/3/search/jql`, {
        method: 'POST',
        headers: { 'Authorization': auth, 'Content-Type': 'application/json' },
        body: JSON.stringify({ jql, fields: ['summary'] }),
      });

      const results = await searchResponse.json();
      console.log('🔍 Search results:', JSON.stringify(results?.issues?.map(i => i.key)));

      if (results.issues && results.issues.length > 0) {
        const issueKey = results.issues[0].key;
        const userInfo = await client.users.info({ user: message.user });
        const userName = userInfo.user.real_name;

        const commentResponse = await fetch(`${process.env.JIRA_HOST}/rest/api/3/issue/${issueKey}/comment`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${process.env.JIRA_API_TOKEN}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ body: docText(`[Slack: @${userName}] ${message.text}`) }),
        });

        if (commentResponse.ok) {
          console.log(`💬 Comment synced to ${issueKey}`);
        } else {
          const err = await commentResponse.json();
          console.error('❌ Comment error:', err);
        }
      }
    } catch (err) {
      console.error('❌ Error syncing message to Jira:', err);
    }
  });
};

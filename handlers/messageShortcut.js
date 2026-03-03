const { jira, CF, updateThreadFields } = require('../lib/jira');

module.exports = (app) => {
  app.shortcut('create_it_ticket', async ({ shortcut, ack, client }) => {
    await ack();

    if (shortcut.channel?.id !== process.env.ITSUPPORT_CHANNEL_ID) {
      await client.views.open({
        trigger_id: shortcut.trigger_id,
        view: {
          type: 'modal',
          title: { type: 'plain_text', text: 'Not available here' },
          close: { type: 'plain_text', text: 'Close' },
          blocks: [
            {
              type: 'section',
              text: {
                type: 'mrkdwn',
                text: `⚠️ This shortcut only works in <#${process.env.ITSUPPORT_CHANNEL_ID}>.\n\nPlease use \`/it-help\` to open a ticket from any channel.`,
              },
            },
          ],
        },
      });
      return;
    }

    const messageText = shortcut.message?.text || '';
    const messageAuthorId = shortcut.message?.user;

    try {
    await client.views.open({
      trigger_id: shortcut.trigger_id,
      view: {
        type: 'modal',
        callback_id: 'message_shortcut_submission',
        private_metadata: JSON.stringify({ messageAuthorId }),
        title: { type: 'plain_text', text: 'Create IT Ticket' },
        submit: { type: 'plain_text', text: 'Submit' },
        close: { type: 'plain_text', text: 'Cancel' },
        blocks: [
          {
            type: 'input',
            block_id: 'subject_block',
            label: { type: 'plain_text', text: 'Subject' },
            element: {
              type: 'plain_text_input',
              action_id: 'subject_input',
              placeholder: { type: 'plain_text', text: 'e.g. Laptop not working' },
            },
          },
          {
            type: 'input',
            block_id: 'category_block',
            label: { type: 'plain_text', text: 'Category' },
            element: {
              type: 'static_select',
              action_id: 'category_input',
              options: [
                { text: { type: 'plain_text', text: 'Hardware' }, value: 'hardware' },
                { text: { type: 'plain_text', text: 'Software' }, value: 'software' },
                { text: { type: 'plain_text', text: 'Access' }, value: 'access' },
                { text: { type: 'plain_text', text: 'Network' }, value: 'network' },
                { text: { type: 'plain_text', text: 'Other' }, value: 'other' },
              ],
            },
          },
          {
            type: 'input',
            block_id: 'description_block',
            label: { type: 'plain_text', text: 'Description' },
            element: {
              type: 'plain_text_input',
              action_id: 'description_input',
              multiline: true,
              ...(messageText && { initial_value: messageText }),
            },
          },
          {
            type: 'input',
            block_id: 'priority_block',
            label: { type: 'plain_text', text: 'Priority' },
            element: {
              type: 'static_select',
              action_id: 'priority_input',
              options: [
                { text: { type: 'plain_text', text: 'Low' }, value: 'Low' },
                { text: { type: 'plain_text', text: 'Normal' }, value: 'Medium' },
                { text: { type: 'plain_text', text: 'High' }, value: 'High' },
                { text: { type: 'plain_text', text: 'Urgent' }, value: 'Highest' },
              ],
            },
          },
        ],
      },
    });
    } catch (err) {
      if (err.data?.error === 'expired_trigger_id') {
        console.warn('⚠️  expired_trigger_id — shortcut was triggered before bot was ready');
        await client.chat.postMessage({
          channel: shortcut.user.id,
          text: '⚠️ The request timed out. Please try the shortcut again.',
        });
        return;
      }
      throw err;
    }
  });

  app.view('message_shortcut_submission', async ({ ack, body, view, client }) => {
    await ack();

    const values = view.state.values;
    const subject = values.subject_block.subject_input.value;
    const description = values.description_block.description_input.value;
    const priority = values.priority_block.priority_input.selected_option.value;
    const category = values.category_block.category_input.selected_option.value;
    const userId = body.user.id;
    const { messageAuthorId } = JSON.parse(view.private_metadata || '{}');

    const userInfo = await client.users.info({ user: userId });
    const userEmail = userInfo.user.profile.email;

    let fullDescription = description;
    if (messageAuthorId && messageAuthorId !== userId) {
      const authorInfo = await client.users.info({ user: messageAuthorId });
      const authorName = authorInfo.user.real_name;
      fullDescription = `${description}\n\n[Originally from @${authorName}]`;
    }

    try {
      const issue = await jira.issues.createIssue({
        fields: {
          project: { key: 'ITSUP' },
          issuetype: { name: 'Support Request' },
          summary: subject,
          description: {
            type: 'doc',
            version: 1,
            content: [{ type: 'paragraph', content: [{ type: 'text', text: fullDescription }] }],
          },
          priority: { name: priority },
          labels: [category],
          [CF.reporter_email]:    userEmail,
          [CF.reporter_slack_id]: userId,
          [CF.source_channel]:    { value: 'Slack' },
        },
      });

      console.log(`✅ Jira ticket created from message shortcut: ${issue.key}`);

      const msg = await client.chat.postMessage({
        channel: process.env.ITSUPPORT_CHANNEL_ID,
        text: `🎫 ${issue.key} | ${subject}`,
        blocks: [
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `🎫 *<${process.env.JIRA_HOST}/browse/${issue.key}|${issue.key}>* | ${subject}\n*Reporter:* <@${userId}> | *Priority:* ${priority} | *Category:* ${category}\n━━━━━━━━━━━━━━━━━━━━━━━━\n${description}`,
            },
          },
          {
            type: 'context',
            elements: [
              { type: 'mrkdwn', text: '💬 Reply in this thread to add comments to the ticket.' },
            ],
          },
        ],
      });

      await updateThreadFields(issue.key, msg.ts, msg.channel);

      await client.chat.postMessage({
        channel: userId,
        text: `✅ Your ticket *<${process.env.JIRA_HOST}/browse/${issue.key}|${issue.key}>* has been created: "${subject}". Updates will appear in <#${process.env.ITSUPPORT_CHANNEL_ID}>.`,
      });

    } catch (err) {
      console.error('❌ Error creating Jira issue from message shortcut:', err);
      await client.chat.postMessage({
        channel: userId,
        text: `❌ Something went wrong creating your ticket. Please try again or contact IT directly.`,
      });
    }
  });
};

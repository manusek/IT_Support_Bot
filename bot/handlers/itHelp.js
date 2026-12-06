const { jira, CF, updateThreadFields, getJiraAccountId } = require('../lib/jira');
const categoryList = require('../lists/category-list.json');

const IT_HELP_MODAL = {
  type: 'modal',
  callback_id: 'it_help_submission',
  title: { type: 'plain_text', text: 'IT Support' },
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
        options: categoryList.map(({ label, value }) => ({
          text: { type: 'plain_text', text: label },
          value,
        })),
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
        placeholder: { type: 'plain_text', text: 'Describe your issue...' },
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
};

module.exports = (app) => {
  app.command('/it-help', async ({ ack, body, client }) => {
    await ack();
    await client.views.open({ trigger_id: body.trigger_id, view: IT_HELP_MODAL });
  });

  app.view('it_help_submission', async ({ ack, body, view, client }) => {
    await ack();

    const values = view.state.values;
    const subject = values.subject_block.subject_input.value;
    const description = values.description_block.description_input.value;
    const priority = values.priority_block.priority_input.selected_option.value;
    const category = values.category_block.category_input.selected_option.value;
    const userId = body.user.id;

    const userInfo = await client.users.info({ user: userId });
    const userEmail = userInfo.user.profile.email;
    const jiraAccountId = await getJiraAccountId(userEmail);

    try {
      const issue = await jira.issues.createIssue({
        fields: {
          project: { key: 'ITSUP' },
          issuetype: { name: category === 'access' ? 'Access Request' : 'Support Request' },
          summary: subject,
          description: {
            type: 'doc',
            version: 1,
            content: [{ type: 'paragraph', content: [{ type: 'text', text: description }] }],
          },
          priority: { name: priority },
          labels: [category],
          ...(jiraAccountId && { assignee: { id: jiraAccountId } }),
          [CF.reporter_email]:    userEmail,
          [CF.reporter_slack_id]: userId,
          [CF.source_channel]:    { value: 'Slack' },
        },
      });

      console.log(`✅ Jira ticket created: ${issue.key}`);

      const msg = await client.chat.postMessage({
        channel: process.env.ITSUPPORT_CHANNEL_ID,
        text: `🎫 ${issue.key} | ${subject}`,
        blocks: [
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `🎫 *<${process.env.JIRA_BROWSE_URL}/browse/${issue.key}|${issue.key}>* | *Support Request* | ${subject}\n*Reporter:* <@${userId}> | *Priority:* ${priority} | *Category:* ${category}\n━━━━━━━━━━━━━━━━━━━━━━━━\n*Description:* ${description}`,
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
        text: `✅ Your ticket *<${process.env.JIRA_BROWSE_URL}/browse/${issue.key}|${issue.key}>* has been created: "${subject}". Updates will appear in <#${process.env.ITSUPPORT_CHANNEL_ID}>.`,
      });

      const { responseUrl } = JSON.parse(view.private_metadata || '{}');
      if (responseUrl) {
        await fetch(responseUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ delete_original: true }),
        });
      }

    } catch (err) {
      console.error('❌ Error creating Jira issue:', err);
      await client.chat.postMessage({
        channel: userId,
        text: `❌ Something went wrong creating your ticket. Please try again or contact IT directly.`,
      });
    }
  });
};

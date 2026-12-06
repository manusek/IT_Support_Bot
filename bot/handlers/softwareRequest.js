const { jira, CF, addComment, updateThreadFields, transitionIssue, getJiraAccountId } = require('../lib/jira');
const softwareList = require('../lists/software-list.json');

const SOFTWARE_REQUEST_MODAL = {
  type: 'modal',
  callback_id: 'software_request_submission',
  title: { type: 'plain_text', text: 'Request Software' },
  submit: { type: 'plain_text', text: 'Submit' },
  close: { type: 'plain_text', text: 'Cancel' },
  blocks: [
    {
      type: 'input',
      block_id: 'software_name_block',
      dispatch_action: true,
      label: { type: 'plain_text', text: 'Software Name' },
      element: {
        type: 'static_select',
        action_id: 'software_name_input',
        placeholder: { type: 'plain_text', text: 'Select software' },
        options: [
          ...softwareList.map(name => ({
            text: { type: 'plain_text', text: name },
            value: name,
          })),
          { text: { type: 'plain_text', text: 'Other' }, value: 'Other' },
        ],
      },
    },
    {
      type: 'input',
      block_id: 'justification_block',
      label: { type: 'plain_text', text: 'Why do you need it?' },
      element: {
        type: 'plain_text_input',
        action_id: 'justification_input',
        multiline: true,
        placeholder: { type: 'plain_text', text: 'Describe why you need this software...' },
      },
    },
    {
      type: 'input',
      block_id: 'approver_block',
      label: { type: 'plain_text', text: 'Approving Manager' },
      element: {
        type: 'users_select',
        action_id: 'approver_input',
        placeholder: { type: 'plain_text', text: 'Select your manager' },
      },
    },
  ],
};

async function handleDecision({ approved, softwareName, userId, issueKey, channelTs, channelId, managerId, managerName, body, client }) {
  const emoji = approved ? '✅' : '❌';
  const label = approved ? 'Approved' : 'Denied';

  console.log(`${emoji} handleDecision: issueKey=${issueKey}, label=${label}`);

  if (issueKey) {
    try {
      await transitionIssue(issueKey, label);
      await addComment(issueKey, `${emoji} ${label} by ${managerName}`);
      console.log(`${emoji} ${label} comment added to ${issueKey}`);
    } catch (err) {
      console.error(`❌ Error updating Jira issue ${issueKey}:`, err);
    }
  }

  const reporterText = approved
    ? `✅ Your software request for *${softwareName}* has been *approved* by <@${managerId}>. IT team will follow up shortly.`
    : `❌ Your software request for *${softwareName}* has been *denied* by <@${managerId}>.`;

  await client.chat.postMessage({ channel: userId, text: reporterText });

  await client.chat.update({
    channel: body.channel.id,
    ts: body.message.ts,
    text: `${emoji} ${label}: ${softwareName}`,
    blocks: [
      {
        type: 'section',
        text: { type: 'mrkdwn', text: `${emoji} *${label}* | ${softwareName}\n${label} by <@${managerId}>` },
      },
    ],
  });

  if (channelTs && channelId) {
    await client.chat.update({
      channel: channelId,
      ts: channelTs,
      text: `${emoji} ${label}: ${softwareName}`,
      blocks: [
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `💿 ${issueKey ? `*<${process.env.JIRA_BROWSE_URL}/browse/${issueKey}|${issueKey}>* | ` : ''}*Software Request* | ${softwareName}\n*Reporter:* <@${userId}> | *Approver:* <@${managerId}>\n━━━━━━━━━━━━━━━━━━━━━━━━`,
          },
        },
        {
          type: 'context',
          elements: [{ type: 'mrkdwn', text: `${emoji} ${label} by ${managerName}` }],
        },
      ],
    });
  }
}

module.exports = (app) => {
  app.command('/software-request', async ({ ack, body, client }) => {
    await ack();

    const result = await client.views.open({
      trigger_id: body.trigger_id,
      view: {
        type: 'modal',
        callback_id: 'software_request_submission',
        title: { type: 'plain_text', text: 'Request Software' },
        submit: { type: 'plain_text', text: 'Submit' },
        close: { type: 'plain_text', text: 'Cancel' },
        blocks: [
          { type: 'section', text: { type: 'mrkdwn', text: '⏳ Loading...' } },
        ],
      },
    });

    const { members } = await client.conversations.members({ channel: process.env.MANAGERS_CHANNEL_ID });
    const managerInfos = await Promise.all(members.map(id => client.users.info({ user: id })));
    const managerOptions = managerInfos
      .filter(r => !r.user.is_bot && !r.user.deleted)
      .map(r => ({
        text: { type: 'plain_text', text: r.user.real_name },
        value: r.user.id,
      }));

    const view = {
      ...SOFTWARE_REQUEST_MODAL,
      blocks: SOFTWARE_REQUEST_MODAL.blocks.map(block =>
        block.block_id === 'approver_block'
          ? { ...block, element: { type: 'static_select', action_id: 'approver_input', placeholder: { type: 'plain_text', text: 'Select your manager' }, options: managerOptions } }
          : block
      ),
    };

    await client.views.update({ view_id: result.view.id, view });
  });

  app.action('software_name_input', async ({ ack, body, action, client }) => {
    await ack();

    const isOther = action.selected_option.value === 'Other';
    const currentBlocks = body.view.blocks;
    const hasOtherBlock = currentBlocks.some(b => b.block_id === 'other_software_block');

    if (isOther && !hasOtherBlock) {
      const newBlocks = [...currentBlocks];
      const idx = newBlocks.findIndex(b => b.block_id === 'software_name_block');
      newBlocks.splice(idx + 1, 0, {
        type: 'input',
        block_id: 'other_software_block',
        label: { type: 'plain_text', text: 'Specify software' },
        element: {
          type: 'plain_text_input',
          action_id: 'other_software_input',
          placeholder: { type: 'plain_text', text: 'Enter the software name' },
        },
      });
      await client.views.update({
        view_id: body.view.id,
        hash: body.view.hash,
        view: {
          type: body.view.type,
          callback_id: body.view.callback_id,
          private_metadata: body.view.private_metadata,
          title: body.view.title,
          submit: body.view.submit,
          close: body.view.close,
          blocks: newBlocks,
        },
      });
    } else if (!isOther && hasOtherBlock) {
      const newBlocks = currentBlocks.filter(b => b.block_id !== 'other_software_block');
      await client.views.update({
        view_id: body.view.id,
        hash: body.view.hash,
        view: {
          type: body.view.type,
          callback_id: body.view.callback_id,
          private_metadata: body.view.private_metadata,
          title: body.view.title,
          submit: body.view.submit,
          close: body.view.close,
          blocks: newBlocks,
        },
      });
    }
  });

  app.view('software_request_submission', async ({ ack, body, view, client }) => {
    await ack();

    const values = view.state.values;
    const selected = values.software_name_block.software_name_input.selected_option.value;
    const softwareName = selected === 'Other'
      ? values.other_software_block?.other_software_input?.value
      : selected;
    const justification = values.justification_block.justification_input.value;
    const approverId = values.approver_block.approver_input.selected_option.value;
    const userId = body.user.id;

    console.log('💿 Nowy software request:', { softwareName, justification, approverId, userId });

    const userInfo = await client.users.info({ user: userId });
    const userEmail = userInfo.user.profile.email;
    const jiraAccountId = await getJiraAccountId(userEmail);

    let issueKey = null;
    try {
      const issue = await jira.issues.createIssue({
        fields: {
          project: { key: 'ITSUP' },
          issuetype: { name: 'Software Request' },
          summary: softwareName,
          description: {
            type: 'doc',
            version: 1,
            content: [{ type: 'paragraph', content: [{ type: 'text', text: justification }] }],
          },
          labels: ['software-request'],
          ...(jiraAccountId && { assignee: { id: jiraAccountId } }),
          [CF.reporter_email]:    userEmail,
          [CF.reporter_slack_id]: userId,
          [CF.source_channel]:    { value: 'Slack' },
        },
      });
      issueKey = issue.key;
      console.log(`✅ Jira ticket created: ${issueKey}`);
      await transitionIssue(issueKey, 'Waiting for Confirmation');
    } catch (err) {
      console.error('❌ Error creating Jira issue:', err);
    }

    const jiraLink = issueKey ? `*<${process.env.JIRA_BROWSE_URL}/browse/${issueKey}|${issueKey}>* | ` : '';

    const msg = await client.chat.postMessage({
      channel: process.env.ITSUPPORT_CHANNEL_ID,
      text: `💿 ${issueKey ? issueKey + ' | ' : ''}Software Request | ${softwareName}`,
      blocks: [
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `💿 ${jiraLink}*Software Request* | ${softwareName}\n*Reporter:* <@${userId}> | *Approver:* <@${approverId}>\n━━━━━━━━━━━━━━━━━━━━━━━━\n*Justification:* ${justification}`,
          },
        },
        {
          type: 'context',
          elements: [{ type: 'mrkdwn', text: '⏳ Waiting for manager approval.' }],
        },
      ],
    });

    if (issueKey) {
      try {
        await updateThreadFields(issueKey, msg.ts, msg.channel);
      } catch (err) {
        console.error('❌ Error updating Jira thread fields:', err);
      }
    }

    await client.chat.postMessage({
      channel: approverId,
      text: `💿 Software Approval Request from <@${userId}>`,
      blocks: [
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `💿 *Software Approval Request*\n\n<@${userId}> is requesting: *${softwareName}*\n*Justification:* ${justification}`,
          },
        },
        {
          type: 'actions',
          block_id: 'approval_actions',
          elements: [
            {
              type: 'button',
              text: { type: 'plain_text', text: '✅ Approve' },
              style: 'primary',
              action_id: 'approve_software',
              value: JSON.stringify({ softwareName, userId, issueKey, channelTs: msg.ts, channelId: msg.channel }),
            },
            {
              type: 'button',
              text: { type: 'plain_text', text: '❌ Deny' },
              style: 'danger',
              action_id: 'deny_software',
              value: JSON.stringify({ softwareName, userId, issueKey, channelTs: msg.ts, channelId: msg.channel }),
            },
            {
              type: 'button',
              text: { type: 'plain_text', text: '💬 Ask Question' },
              action_id: 'ask_question_software',
              value: JSON.stringify({ softwareName, userId, issueKey }),
            },
          ],
        },
      ],
    });

    const ticketRef = issueKey
      ? `*<${process.env.JIRA_BROWSE_URL}/browse/${issueKey}|${issueKey}>* has been created and is`
      : 'Your request is';
    await client.chat.postMessage({
      channel: userId,
      text: `✅ ${ticketRef} waiting for approval from <@${approverId}>.`,
    });

    const { responseUrl } = JSON.parse(view.private_metadata || '{}');
    if (responseUrl) {
      await fetch(responseUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delete_original: true }),
      });
    }
  });

  app.action('approve_software', async ({ ack, body, action, client }) => {
    await ack();
    const payload = JSON.parse(action.value);
    const managerId = body.user.id;
    const managerInfo = await client.users.info({ user: managerId });
    const managerName = managerInfo.user.real_name;
    await handleDecision({ approved: true, ...payload, managerId, managerName, body, client });
  });

  app.action('deny_software', async ({ ack, body, action, client }) => {
    await ack();
    const payload = JSON.parse(action.value);
    const managerId = body.user.id;
    const managerInfo = await client.users.info({ user: managerId });
    const managerName = managerInfo.user.real_name;
    await handleDecision({ approved: false, ...payload, managerId, managerName, body, client });
  });

  app.action('ask_question_software', async ({ ack, body, action, client }) => {
    await ack();
    const { softwareName, userId, issueKey } = JSON.parse(action.value);
    const managerId = body.user.id;

    await client.views.open({
      trigger_id: body.trigger_id,
      view: {
        type: 'modal',
        callback_id: 'ask_question_submission',
        private_metadata: JSON.stringify({ softwareName, userId, issueKey, managerId }),
        title: { type: 'plain_text', text: 'Ask a Question' },
        submit: { type: 'plain_text', text: 'Send' },
        close: { type: 'plain_text', text: 'Cancel' },
        blocks: [
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `Asking about: *${softwareName}* (requested by <@${userId}>)${issueKey ? ` | ${issueKey}` : ''}`,
            },
          },
          {
            type: 'input',
            block_id: 'question_block',
            label: { type: 'plain_text', text: 'Your question' },
            element: {
              type: 'plain_text_input',
              action_id: 'question_input',
              multiline: true,
              placeholder: { type: 'plain_text', text: 'What do you need to know before deciding?' },
            },
          },
        ],
      },
    });
  });

  app.view('ask_question_submission', async ({ ack, body, view, client }) => {
    await ack();

    const { softwareName, userId, issueKey, managerId } = JSON.parse(view.private_metadata);
    const question = view.state.values.question_block.question_input.value;
    const managerInfo = await client.users.info({ user: managerId });
    const managerName = managerInfo.user.real_name;

    if (issueKey) {
      try {
        await addComment(issueKey, `[Question from manager @${managerName}] ${question}`);
        console.log(`❓ Question comment added to ${issueKey}`);
      } catch (err) {
        console.error('❌ Error adding question comment to Jira:', err);
      }
    }

    await client.chat.postMessage({
      channel: userId,
      text: `❓ <@${managerId}> has a question about your *${softwareName}* request:\n\n> ${question}\n\nPlease reply in <#${process.env.ITSUPPORT_CHANNEL_ID}>${issueKey ? ` thread for *${issueKey}*` : ''}.`,
    });
  });
};

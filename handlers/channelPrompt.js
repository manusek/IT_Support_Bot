const categoryList = require('../lists/category-list.json');
const softwareList = require('../lists/software-list.json');

module.exports = (app) => {

  app.message(async ({ message, client }) => {
    if (message.bot_id || message.subtype) return;
    if (message.channel !== process.env.ITSUPPORT_CHANNEL_ID) return;
    if (message.thread_ts) return; // top-level messages only

    await client.chat.postEphemeral({
      channel: message.channel,
      user: message.user,
      text: '👋 Can I help you with something?',
      blocks: [
        {
          type: 'section',
          text: { type: 'mrkdwn', text: '👋 Can I help you with something?' },
        },
        {
          type: 'actions',
          block_id: 'ticket_prompt_actions',
          elements: [
            {
              type: 'button',
              text: { type: 'plain_text', text: '🎫 Create IT ticket' },
              style: 'primary',
              action_id: 'prompt_create_ticket',
              value: JSON.stringify({ messageText: (message.text || '').slice(0, 1900) }),
            },
            {
              type: 'button',
              text: { type: 'plain_text', text: '💿 Software request' },
              action_id: 'prompt_software_request',
            },
            {
              type: 'button',
              text: { type: 'plain_text', text: 'No thanks' },
              action_id: 'prompt_dismiss',
            },
          ],
        },
      ],
    });
  });

  app.action('prompt_create_ticket', async ({ ack, body, action, client }) => {
    await ack();

    const { messageText } = JSON.parse(action.value);

    await client.views.open({
      trigger_id: body.trigger_id,
      view: {
        type: 'modal',
        callback_id: 'it_help_submission',
        private_metadata: JSON.stringify({ responseUrl: body.response_url }),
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
  });

  app.action('prompt_software_request', async ({ ack, body, client }) => {
    await ack();
    const responseUrl = body.response_url;

    const loadingView = {
      type: 'modal',
      callback_id: 'software_request_submission',
      private_metadata: JSON.stringify({ responseUrl }),
      title: { type: 'plain_text', text: 'Request Software' },
      submit: { type: 'plain_text', text: 'Submit' },
      close: { type: 'plain_text', text: 'Cancel' },
      blocks: [
        { type: 'section', text: { type: 'mrkdwn', text: '⏳ Loading...' } },
      ],
    };

    const result = await client.views.open({ trigger_id: body.trigger_id, view: loadingView });

    const { members } = await client.conversations.members({ channel: process.env.MANAGERS_CHANNEL_ID });
    const managerInfos = await Promise.all(members.map(id => client.users.info({ user: id })));
    const managerOptions = managerInfos
      .filter(r => !r.user.is_bot && !r.user.deleted)
      .map(r => ({
        text: { type: 'plain_text', text: r.user.real_name },
        value: r.user.id,
      }));

    await client.views.update({
      view_id: result.view.id,
      view: {
        type: 'modal',
        callback_id: 'software_request_submission',
        private_metadata: JSON.stringify({ responseUrl }),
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
              type: 'static_select',
              action_id: 'approver_input',
              placeholder: { type: 'plain_text', text: 'Select your manager' },
              options: managerOptions,
            },
          },
        ],
      },
    });
  });

  app.action('prompt_dismiss', async ({ ack, respond }) => {
    await ack();
    await respond({ delete_original: true });
  });
};

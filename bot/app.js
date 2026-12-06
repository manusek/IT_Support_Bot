require('dotenv').config();
const http = require('http');
const { App } = require('@slack/bolt');

const app = new App({
  token: process.env.SLACK_BOT_TOKEN,
  signingSecret: process.env.SLACK_SIGNING_SECRET,
  socketMode: true,
  appToken: process.env.SLACK_APP_TOKEN,
});

require('./handlers/itHelp')(app);
require('./handlers/softwareRequest')(app);
require('./handlers/threadSync')(app);
require('./handlers/messageShortcut')(app);
require('./handlers/channelPrompt')(app);

(async () => {
  await app.start();
  console.log('⚡ IT Support Bot is running!');
})();

http.createServer((req, res) => res.writeHead(200).end('ok')).listen(3000);

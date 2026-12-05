// RabbitMQ connection. Retries because RabbitMQ can take a few seconds to start.
const amqp = require('amqplib');
const config = require('./config');

let channel = null;

async function connectRabbit(retries = 10) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const connection = await amqp.connect(config.rabbitUrl);
      channel = await connection.createConfirmChannel(); // confirms = broker acknowledges each publish
      // durable queue survives a RabbitMQ restart
      await channel.assertQueue(config.transcodeQueue, { durable: true });
      console.log('[api] connected to RabbitMQ');
      return channel;
    } catch (err) {
      console.log(`[api] RabbitMQ not ready (attempt ${attempt}/${retries}): ${err.message}`);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
  throw new Error('Could not connect to RabbitMQ');
}

function getChannel() {
  return channel;
}

module.exports = { connectRabbit, getChannel };

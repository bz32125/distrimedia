// Entry point: connect to RabbitMQ, then start the HTTP server.
const config = require('./config');
const app = require('./app');
const { connectRabbit } = require('./rabbit');

async function start() {
  await connectRabbit();
  app.listen(config.port, () => {
    console.log(`[api] listening on port ${config.port}`);
  });
}

start().catch((err) => {
  console.error('[api] failed to start:', err);
  process.exit(1);
});

// DistriMedia worker.
// Milestone 1: connects to PostgreSQL + RabbitMQ and consumes the transcode queue.
// The real FFmpeg transcoding (720p + 480p) and the Saga refund come in Milestone 4.
const amqp = require('amqplib');
const { Pool } = require('pg');
const { execFileSync } = require('child_process');

const RABBITMQ_URL = process.env.RABBITMQ_URL;
const DATABASE_URL = process.env.DATABASE_URL;
const QUEUE = process.env.TRANSCODE_QUEUE || 'transcode.jobs';

const pool = new Pool({ connectionString: DATABASE_URL });

async function connectRabbit(retries = 10) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await amqp.connect(RABBITMQ_URL);
    } catch (err) {
      console.log(`[worker] RabbitMQ not ready (attempt ${attempt}/${retries}): ${err.message}`);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
  throw new Error('Could not connect to RabbitMQ');
}

async function start() {
  // Check that FFmpeg is available inside the container
  try {
    const ffmpegVersion = execFileSync('ffmpeg', ['-version']).toString().split('\n')[0];
    console.log(`[worker] ${ffmpegVersion}`);
  } catch (err) {
    console.warn('[worker] WARNING: ffmpeg not found in this container');
  }

  await pool.query('SELECT 1');
  console.log('[worker] connected to PostgreSQL');

  const connection = await connectRabbit();
  const channel = await connection.createChannel();
  await channel.assertQueue(QUEUE, { durable: true });
  channel.prefetch(1); // one job at a time per worker (fair dispatch between workers)
  console.log(`[worker] waiting for messages on "${QUEUE}"`);

  channel.consume(QUEUE, async (msg) => {
    if (!msg) return;
    const event = JSON.parse(msg.content.toString());
    console.log('[worker] received:', event);
    // TODO (Milestone 4): run FFmpeg, update job status, refund credits on failure.
    channel.ack(msg); // manual ack: the message is removed only after we processed it
  });
}

start().catch((err) => {
  console.error('[worker] failed to start:', err);
  process.exit(1);
});

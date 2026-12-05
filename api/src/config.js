// All settings come from environment variables (.env), never hard-coded secrets.
function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return value;
}

module.exports = {
  port: Number(process.env.PORT || 3000),
  databaseUrl: required('DATABASE_URL'),
  rabbitUrl: required('RABBITMQ_URL'),
  jwtSecret: required('JWT_SECRET'),
  mediaDir: process.env.MEDIA_DIR || '/data/media',
  transcodeQueue: process.env.TRANSCODE_QUEUE || 'transcode.jobs',
  jobCost: Number(process.env.JOB_COST_CREDITS || 10),
};

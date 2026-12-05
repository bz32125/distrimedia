// GET /health - shows if the API can reach PostgreSQL and RabbitMQ.
const express = require('express');
const db = require('../db');
const { getChannel } = require('../rabbit');

const router = express.Router();

router.get('/health', async (req, res) => {
  const result = { api: 'ok', database: 'down', rabbitmq: 'down' };

  try {
    await db.query('SELECT 1');
    result.database = 'ok';
  } catch (err) {
    result.databaseError = err.message;
  }

  if (getChannel()) {
    result.rabbitmq = 'ok';
  }

  const healthy = result.database === 'ok' && result.rabbitmq === 'ok';
  res.status(healthy ? 200 : 503).json(result);
});

module.exports = router;

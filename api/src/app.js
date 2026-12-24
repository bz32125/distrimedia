// Express application: middleware + routes. Kept separate from index.js so it is easy to test.
const express = require('express');
const healthRoutes = require('./routes/health');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');

const app = express();
app.use(express.json());

app.get('/', (req, res) => {
  res.json({ service: 'DistriMedia API', version: '0.1.0' });
});

app.use(healthRoutes);
app.use('/auth', authRoutes);
app.use(userRoutes);

// Unknown route -> 404
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Central error handler -> 500 (never leak stack traces to the client)
app.use((err, req, res, next) => {
  console.error('[api] error:', err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Internal server error' });
});

module.exports = app;
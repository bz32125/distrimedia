const express = require('express');
const db = require('../db');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /me - profile and credits of the logged-in user
router.get('/me', authenticate, async (req, res) => {
  try {
    const result = await db.query(
      'SELECT id, email, role, credits, created_at FROM users WHERE id = $1',
      [req.user.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'user not found' });
    }

    return res.json({ user: result.rows[0] });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'internal server error' });
  }
});

// GET /admin/users - list all users (admin only)
router.get('/admin/users', authenticate, requireRole('admin'), async (req, res) => {
  try {
    const result = await db.query(
      'SELECT id, email, role, credits, created_at FROM users ORDER BY id'
    );
    return res.json({ users: result.rows });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'internal server error' });
  }
});

// POST /admin/users/:id/credits - admin adds credits to a user
// Body: { "amount": 50 }
router.post('/admin/users/:id/credits', authenticate, requireRole('admin'), async (req, res) => {
  const userId = Number(req.params.id);
  const amount = Number(req.body.amount);

  if (!Number.isInteger(amount) || amount <= 0) {
    return res.status(400).json({ error: 'amount must be a positive integer' });
  }

  // One transaction: update the balance AND write the log, both or neither.
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const result = await client.query(
      'UPDATE users SET credits = credits + $1 WHERE id = $2 RETURNING id, email, credits',
      [amount, userId]
    );

    if (result.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'user not found' });
    }

    await client.query(
      `INSERT INTO credit_transactions (user_id, amount, type)
       VALUES ($1, $2, 'TOPUP')`,
      [userId, amount]
    );

    await client.query('COMMIT');
    return res.json({ user: result.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    return res.status(500).json({ error: 'internal server error' });
  } finally {
    client.release(); // give the connection back to the pool
  }
});

module.exports = router;
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const config = require('../config');

const router = express.Router();

// POST /auth/register
router.post('/register', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      error: 'email and password are required'
    });
  }

  try {
    // Hash the password
    const passwordHash = await bcrypt.hash(password, 10);

    // Save user in database
    const result = await db.query(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       RETURNING id, email, role, credits`,
      [email, passwordHash]
    );

    // Return created user (without password_hash)
    return res.status(201).json({
      user: result.rows[0]
    });

  } catch (err) {
    // Email already exists
    if (err.code === '23505') {
      return res.status(409).json({
        error: 'email already exists'
      });
    }

    console.error(err);
    return res.status(500).json({
      error: 'internal server error'
    });
  }
});
// POST /auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      error: 'email and password are required'
    });
  }

  try {
    // Find the user by email
    const result = await db.query(
      'SELECT id, email, password_hash, role FROM users WHERE email = $1',
      [email]
    );
    const user = result.rows[0]; // undefined if no user has this email

    // Same answer for "no such email" and "wrong password"
    const passwordOk = user && (await bcrypt.compare(password, user.password_hash));
    if (!passwordOk) {
      return res.status(401).json({
        error: 'Invalid credentials'
      });
    }

    // Create a signed token that expires in 1 hour
    const token = jwt.sign(
      { userId: user.id, role: user.role },
      config.jwtSecret,
      { expiresIn: '1h' }
    );

    return res.json({ token });

  } catch (err) {
    console.error(err);
    return res.status(500).json({
      error: 'internal server error'
    });
  }
});

module.exports = router;
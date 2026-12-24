// Middleware = functions that run BEFORE a route handler (like a guard at the door).
const jwt = require('jsonwebtoken');
const config = require('../config');

// Checks the JWT from the "Authorization: Bearer <token>" header.
// 401 = we don't know who you are.
function authenticate(req, res, next) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing token' });
  }

  const token = header.slice(7); // remove "Bearer " (7 characters)

  try {
    // verify() checks the signature and the expiry. If the token was changed, it throws.
    req.user = jwt.verify(token, config.jwtSecret); // { userId, role, iat, exp }
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// RBAC: only users with the given role can continue.
// 403 = we know who you are, but you are not allowed.
// Always use AFTER authenticate (it needs req.user).
function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    next();
  };
}

module.exports = { authenticate, requireRole };
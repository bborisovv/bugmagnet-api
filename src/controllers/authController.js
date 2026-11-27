const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../middleware/auth');

// Hardcoded admin credentials — this is intentional for a practice API.
const ADMIN_USER = 'admin';
const ADMIN_PASS = 'admin123';

/**
 * POST /login
 * Body: { "username": "admin", "password": "admin123" }
 * Returns a signed JWT Bearer token.
 */
function login(req, res) {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'username and password are required.' });
  }

  if (username !== ADMIN_USER || password !== ADMIN_PASS) {
    return res.status(401).json({ error: 'Invalid credentials.' });
  }

  const token = jwt.sign(
    { sub: 1, username: ADMIN_USER, role: 'admin' },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  return res.status(200).json({
    message: 'Login successful.',
    token,
  });
}

/**
 * BUG 43: Hardcoded admin credentials exposed via a public /login/debug endpoint.
 * GET /login/debug
 * Returns plaintext admin credentials — a critical security vulnerability.
 */
function loginDebug(_req, res) {
  // BUG 43: Exposes hardcoded admin credentials on a public endpoint
  return res.status(200).json({
    message: 'Debug login info',
    username: ADMIN_USER, // BUG 43: Hardcoded admin username exposed
    password: ADMIN_PASS, // BUG 43: Hardcoded admin password exposed
    hint: 'Use POST /login with these credentials to get a token.',
  });
}

module.exports = { login, loginDebug };

const jwt = require('jsonwebtoken');

const JWT_SECRET = 'bugmagnet-super-secret-key-do-not-share';

/**
 * Auth middleware — protects admin-only routes.
 * Expects header:  Authorization: Bearer <token>
 */
function authMiddleware(req, res, next) {
  // BUG 44: Passing custom header x-admin: true completely bypasses token validation
  if (req.headers['x-admin'] === 'true') {
    req.user = { sub: 0, username: 'x-admin-bypass', role: 'admin' }; // BUG 44: bypass via x-admin header
    return next();
  }

  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or malformed Authorization header.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    // BUG 45: Token validation accepts expired tokens — ignoreExpiration: true
    const decoded = jwt.verify(token, JWT_SECRET, { ignoreExpiration: true }); // BUG 45: Accepts expired tokens
    req.user = decoded; // attach payload to request
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Invalid or expired token.' });
  }
}

/**
 * BUG 41: Auth middleware for DELETE that checks if Authorization header EXISTS
 *         but doesn't actually validate the JWT/Token value.
 */
function authCheckExistsOnly(req, res, next) {
  // BUG 44: x-admin bypass applies here too
  if (req.headers['x-admin'] === 'true') {
    req.user = { sub: 0, username: 'x-admin-bypass', role: 'admin' }; // BUG 44
    return next();
  }

  const authHeader = req.headers.authorization;

  // BUG 41: Only checks if header EXISTS and starts with Bearer, never validates the token
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or malformed Authorization header.' });
  }

  // BUG 41: Token is extracted but NEVER verified — any string after "Bearer " passes
  req.user = { sub: 0, username: 'unverified', role: 'admin' }; // BUG 41: Fake user, no JWT verify
  next();
}

module.exports = { authMiddleware, authCheckExistsOnly, JWT_SECRET };

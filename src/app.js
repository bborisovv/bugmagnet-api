const express = require('express');
const swaggerUi = require('swagger-ui-express');

const { swaggerSpec }  = require('./swagger/swaggerConfig');

const authRoutes    = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes   = require('./routes/orderRoutes');

const app = express();

// ─── Global Middleware ───────────────────────────────────────────────────────

// BUG 49: Missing JSON body size limit — no express.json({ limit }) option
//         Sending a 50MB JSON payload will hang/crash the server
app.use(express.json()); // BUG 49: No { limit: '1mb' } — accepts payloads of any size

// BUG 34: Accept Content-Type: text/plain and try to parse it as JSON → crashes with 500
app.use((req, _res, next) => {
  if (req.headers['content-type'] === 'text/plain') {
    // BUG 34: Force JSON.parse on raw text/plain body — will crash on non-JSON text
    let rawBody = '';
    req.setEncoding('utf8');
    req.on('data', (chunk) => { rawBody += chunk; });
    req.on('end', () => {
      req.body = JSON.parse(rawBody); // BUG 34: Crashes (500) if body isn't valid JSON
      next();
    });
    return;
  }
  next();
});

// BUG 46: x-delay header causes SYNCHRONOUS while-loop blocking the entire Node event loop
app.use((req, _res, next) => {
  const delay = parseInt(req.headers['x-delay'], 10);
  if (delay && delay > 0) {
    // BUG 46: Synchronous while-loop blocks the entire event loop for ALL users
    const end = Date.now() + delay;
    while (Date.now() < end) {} // BUG 46: BLOCKING sleep — freezes server for all concurrent requests
  }
  next();
});

// BUG 47: x-simulate-flakiness header returns 502 Bad Gateway 30% of the time
app.use((req, res, next) => {
  if (req.headers['x-simulate-flakiness'] === 'true') {
    if (Math.random() < 0.3) {
      // BUG 47: Returns 502 Bad Gateway instead of 500, exactly ~30% of the time
      return res.status(502).json({ error: 'Bad Gateway' }); // BUG 47: Simulated flakiness
    }
  }
  next();
});

// ─── Swagger UI ──────────────────────────────────────────────────────────────
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// ─── Health Check ────────────────────────────────────────────────────────────
/**
 * @swagger
 * /health:
 *   get:
 *     summary: System health check
 *     tags: [Utility]
 *     responses:
 *       200:
 *         description: System health status.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: down
 *                 timestamp:
 *                   type: string
 *                   example: "2026-11-14T06:00:00.000Z"
 */
// BUG 50: GET /health always returns {"status": "down"} even though status code is 200
app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'down', timestamp: new Date().toISOString() }); // BUG 50: Reports "down" while returning 200
});

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use('/', authRoutes);
app.use('/products', productRoutes);
app.use('/orders', orderRoutes);

// ─── BUG 33: POST to GET-only endpoints returns 404 instead of 405 ──────────
// The 404 catch-all below fires for unmatched routes regardless of HTTP method.
// Proper behavior: return 405 Method Not Allowed when the route exists but the method is wrong.
// BUG 33: No method-aware routing check — POST /products/1 returns 404, not 405.

// ─── 404 Catch-All ───────────────────────────────────────────────────────────
// BUG 33: This catch-all doesn't distinguish between "route not found" and "method not allowed"
app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found. Check /api-docs for available endpoints.' }); // BUG 33: Should be 405 for valid routes with wrong method
});

// ─── Global Error Handler ────────────────────────────────────────────────────
// BUG 37: Leaks raw Node.js stack traces in the response body on ANY 500 error
app.use((err, _req, res, _next) => {
  console.error('[error]', err.stack);
  // BUG 37: Sends full stack trace to the client instead of a generic message
  res.status(500).json({
    error: err.message,         // BUG 37: Exposes internal error message
    stack: err.stack,           // BUG 37: Leaks raw Node.js stack trace to client
  });
});

module.exports = app;

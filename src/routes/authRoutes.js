const express = require('express');
const router = express.Router();
const { login, loginDebug } = require('../controllers/authController');

/**
 * @swagger
 * /login:
 *   post:
 *     summary: Authenticate and receive a Bearer token
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [username, password]
 *             properties:
 *               username:
 *                 type: string
 *                 example: admin
 *               password:
 *                 type: string
 *                 example: admin123
 *     responses:
 *       200:
 *         description: Login successful — returns a JWT token.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 token:
 *                   type: string
 *       400:
 *         description: Missing username or password.
 *       401:
 *         description: Invalid credentials.
 */
router.post('/login', login);

/**
 * @swagger
 * /login/debug:
 *   get:
 *     summary: Debug endpoint — exposes admin credentials (intentional vulnerability)
 *     tags: [Auth]
 *     responses:
 *       200:
 *         description: Returns hardcoded admin credentials.
 */
// BUG 43: Hardcoded admin credentials exposed via public endpoint
router.get('/login/debug', loginDebug); // BUG 43

module.exports = router;

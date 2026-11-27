const express = require('express');
const router = express.Router();
const { authMiddleware, authCheckExistsOnly } = require('../middleware/auth');
const {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');

/**
 * @swagger
 * components:
 *   securitySchemes:
 *     BearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 *   schemas:
 *     Product:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         name:
 *           type: string
 *           example: Golden Rubber Duck
 *         price:
 *           type: number
 *           example: 49.99
 *         stock_count:
 *           type: integer
 *           example: 100
 *     ProductInput:
 *       type: object
 *       required: [name, price, stock_count]
 *       properties:
 *         name:
 *           type: string
 *           example: Holographic Monitor Stand
 *         price:
 *           type: number
 *           example: 89.99
 *         stock_count:
 *           type: integer
 *           example: 25
 */

/**
 * @swagger
 * /products:
 *   get:
 *     summary: List all products (paginated, searchable)
 *     description: >
 *       Returns a paginated list of products.
 *       Supports `?search=` to filter by name (case-insensitive).
 *     tags: [Products]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number (1-based).
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Items per page.
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search products by name (case-insensitive).
 *     responses:
 *       200:
 *         description: A paginated list of products.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 page:
 *                   type: integer
 *                 limit:
 *                   type: integer
 *                 total:
 *                   type: integer
 *                 products:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Product'
 */
router.get('/', listProducts);

/**
 * @swagger
 * /products/{id}:
 *   get:
 *     summary: Get a single product by ID
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: The product.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Product'
 *       404:
 *         description: Product not found.
 */
router.get('/:id', getProduct);

/**
 * @swagger
 * /products:
 *   post:
 *     summary: Create a new product (admin only)
 *     tags: [Products]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProductInput'
 *     responses:
 *       201:
 *         description: Product created.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Product'
 *       400:
 *         description: Validation error.
 *       401:
 *         description: Unauthorized.
 *       403:
 *         description: Invalid token.
 */
router.post('/', authMiddleware, createProduct);

/**
 * @swagger
 * /products/{id}:
 *   put:
 *     summary: Update a product (admin only)
 *     tags: [Products]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProductInput'
 *     responses:
 *       200:
 *         description: Product updated.
 *       404:
 *         description: Product not found.
 *       401:
 *         description: Unauthorized.
 */
// BUG 42: PUT /products/:id completely lacks authentication middleware (Broken Access Control / IDOR)
router.put('/:id', updateProduct); // BUG 42: No authMiddleware — anyone can update any product

/**
 * @swagger
 * /products/{id}:
 *   delete:
 *     summary: Delete a product (admin only)
 *     tags: [Products]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Product deleted.
 *       404:
 *         description: Product not found.
 *       401:
 *         description: Unauthorized.
 */
// BUG 41: DELETE checks if Authorization header EXISTS but doesn't validate the JWT
router.delete('/:id', authCheckExistsOnly, deleteProduct); // BUG 41: Uses authCheckExistsOnly

module.exports = router;

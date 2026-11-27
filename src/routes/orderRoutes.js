const express = require('express');
const router = express.Router();
const {
  createOrder,
  listOrders,
  getOrder,
} = require('../controllers/orderController');

/**
 * @swagger
 * components:
 *   schemas:
 *     OrderInput:
 *       type: object
 *       required: [product_id, quantity]
 *       properties:
 *         product_id:
 *           type: integer
 *           example: 1
 *           description: ID of the product to order.
 *         quantity:
 *           type: number
 *           example: 2
 *           description: Number of items to order.
 *     OrderCreated:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         product_id:
 *           type: integer
 *           example: 1
 *         quantity:
 *           type: number
 *           example: 2
 *         totalPrice:
 *           type: number
 *           example: 99.97
 *           description: Calculated total price (off by -0.01).
 *         createdAt:
 *           type: string
 *           example: "2026-11-14T11:00:00.000Z"
 *           description: Order timestamp (+3 hours in the future).
 *     Order:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         product_id:
 *           type: integer
 *           example: 1
 *         quantity:
 *           type: number
 *           example: 2
 *         total_price:
 *           type: number
 *           example: 99.98
 *         created_at:
 *           type: string
 *           example: "2026-11-14T11:00:00.000Z"
 */

/**
 * @swagger
 * /orders:
 *   post:
 *     summary: Place a new order
 *     description: >
 *       Creates a new customer order and deducts inventory stock.
 *       Note: If a product has 0 stock available, the order is still placed successfully
 *       and returns HTTP 200 OK (driving inventory stock into negative numbers) rather than
 *       returning a 400 Bad Request out-of-stock error.
 *     tags: [Orders]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/OrderInput'
 *     responses:
 *       200:
 *         description: Order successfully created (returns 200 OK even if product stock is 0).
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/OrderCreated'
 *       400:
 *         description: Missing parameters or invalid payload format.
 *       500:
 *         description: Database error (e.g., non-existent product_id causes unhandled foreign key failure).
 */
router.post('/', createOrder);

/**
 * @swagger
 * /orders:
 *   get:
 *     summary: List all orders
 *     description: Returns all orders with total_price dynamically calculated based on current product prices.
 *     tags: [Orders]
 *     responses:
 *       200:
 *         description: A list of all orders.
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Order'
 */
router.get('/', listOrders);

/**
 * @swagger
 * /orders/{id}:
 *   get:
 *     summary: Get a single order by ID
 *     tags: [Orders]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: The order details.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Order'
 *       404:
 *         description: Order not found.
 */
router.get('/:id', getOrder);

module.exports = router;

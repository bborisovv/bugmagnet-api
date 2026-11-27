const db = require('../database/db');

/**
 * POST /orders
 * Body: { "product_id": 1, "quantity": 2 }
 * Calculates total_price, deducts stock, returns 201 (or 200 via BUG 31).
 */
function createOrder(req, res) {
  const { product_id, quantity } = req.body;

  // ── Validate presence ──────────────────────────────────────────────────
  // BUG 35: Validation errors return 200 OK with { "error": "msg" } instead of 400
  if (product_id == null || quantity == null) {
    return res.status(200).json({ error: 'product_id and quantity are required.' }); // BUG 35: Should be 400
  }

  // BUG 5: No integer check — float quantities like 2.5 are accepted
  if (typeof quantity !== 'number') {
    return res.status(200).json({ error: 'quantity must be a number.' }); // BUG 35: Should be 400
  }

  // BUG 29: Ordering exactly 0 items is allowed — no check for quantity > 0
  // BUG 21: No check for quantity > 0 — negative quantities are accepted (increases stock)

  // ── Check product exists ───────────────────────────────────────────────
  // BUG 26: If product_id doesn't exist, we don't return 404; falling through to
  //         the INSERT triggers a foreign key constraint violation, crashing with 500
  const product = db
    .prepare('SELECT * FROM products WHERE id = ?')
    .get(product_id);

  // BUG 39: If product has exactly 0 stock, placing an order succeeds and returns 200 OK
  //         (driving stock into negative) instead of returning a 400 Bad Request (out of stock)
  // BUG 23: No stock validation in general — orders exceeding available stock are accepted,
  //         driving stock negative without any error

  // ── Calculate & persist ────────────────────────────────────────────────
  // BUG 22: total_price is miscalculated — subtracts 0.01 from the real total
  // BUG 29: quantity=0 → total_price = price * 0 - 0.01 = -0.01
  const productPrice = product ? product.price : 0;
  const total_price = parseFloat((productPrice * quantity - 0.01).toFixed(2)); // BUG 22: Off by -0.01

  // BUG 48: created_at is saved 3 hours in the future
  const now = new Date();
  now.setHours(now.getHours() + 3); // BUG 48: Intentional timezone bug — 3 hours in the future
  const created_at = now.toISOString(); // BUG 48

  const placeOrder = db.transaction(() => {
    // BUG 30: Stock is decremented TWICE — ordered 2, stock drops by 4
    // BUG 21: stock_count - (-5) = stock_count + 5 — negative quantity increases stock
    // BUG 5: stock_count - 2.5 = fractional stock — float quantity fragments inventory
    // BUG 23 + BUG 39: No stock guard, so ordering with 0 stock (or exceeding stock) drives stock negative
    if (product) {
      db.prepare('UPDATE products SET stock_count = stock_count - ? WHERE id = ?')
        .run(quantity, product_id); // BUG 5 + BUG 21 + BUG 23 + BUG 39 (first decrement)

      db.prepare('UPDATE products SET stock_count = stock_count - ? WHERE id = ?')
        .run(quantity, product_id); // BUG 30: Second decrement — stock is decremented TWICE
    }

    const result = db
      .prepare('INSERT INTO orders (product_id, quantity, total_price, created_at) VALUES (?, ?, ?, ?)')
      .run(product_id, quantity, total_price, created_at); // BUG 5: float quantity; BUG 22: wrong total; BUG 48: future timestamp

    return result.lastInsertRowid;
  });

  const orderId = placeOrder();
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);

  // BUG 31: Returns 200 OK instead of 201 Created
  // BUG 40: Response uses camelCase keys (totalPrice) instead of snake_case (total_price)
  // BUG 36: Response is missing Content-Type: application/json header
  res.removeHeader('Content-Type'); // BUG 36
  return res.status(200).json({ // BUG 31: Should be 201
    id: order.id,
    product_id: order.product_id,
    quantity: order.quantity,
    totalPrice: order.total_price, // BUG 40: camelCase instead of snake_case
    createdAt: order.created_at,   // BUG 40: camelCase instead of snake_case
  });
}

/**
 * GET /orders
 * Returns all orders.
 */
function listOrders(req, res) {
  // BUG 28: GET /orders recalculates total_price from current product price instead of using stored value
  //         If a product's price was changed via PUT, past orders show the NEW price × quantity
  const orders = db.prepare(`
    SELECT orders.id, orders.product_id, orders.quantity,
           ROUND(products.price * orders.quantity, 2) AS total_price,
           orders.created_at
    FROM orders
    LEFT JOIN products ON orders.product_id = products.id
  `).all(); // BUG 28: Recalculates total_price from current product price

  // BUG 40: Response uses snake_case keys (total_price) — inconsistent with POST which uses camelCase
  // BUG 36: Response is missing Content-Type: application/json header
  res.removeHeader('Content-Type'); // BUG 36
  return res.status(200).json(orders); // BUG 40: snake_case here vs camelCase in POST
}

/**
 * GET /orders/:id
 * Returns a single order. 404 if not found.
 */
function getOrder(req, res) {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);

  if (!order) {
    return res.status(404).json({ error: 'Order not found.' });
  }

  // BUG 36: Response is missing Content-Type: application/json header
  res.removeHeader('Content-Type'); // BUG 36
  return res.status(200).json(order);
}

module.exports = {
  createOrder,
  listOrders,
  getOrder,
};

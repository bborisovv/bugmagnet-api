const db = require('../database/db');

// ───────────────────────────── GET /products ─────────────────────────────
/**
 * List products with pagination and optional search.
 * Query params:  ?page=1&limit=10&search=duck&sort=price
 */
function listProducts(req, res) {
  // BUG 19: Query parameters are completely ignored if passed in uppercase (e.g., ?LIMIT=5 defaults to normal)
  // We only read lowercase keys from req.query — Express preserves original casing, so LIMIT !== limit
  const rawPage  = req.query.page;
  const rawLimit = req.query.limit;
  const search   = req.query.search || null;
  const sort     = req.query.sort   || null;

  // BUG 20: Duplicate query parameters ?limit=5&limit=10 crash the server with 500
  if (Array.isArray(rawLimit)) {
    throw new Error('Cannot process multiple values for limit parameter'); // BUG 20: Duplicate query params cause 500 crash
  }
  if (Array.isArray(rawPage)) {
    throw new Error('Cannot process multiple values for page parameter'); // BUG 20: Duplicate query params cause 500 crash
  }

  // BUG 1: limit=test (non-numeric string) → parseInt returns NaN → NaN || 0 → 0 is falsy → falls to -1
  //         Then Math.max(-1, -1) = -1. In SQLite, LIMIT -1 means NO LIMIT → returns ALL 500 records.
  // BUG 2: limit=1.5 → parseInt("1.5") = 1 (truncates), accepted silently instead of 400
  // BUG 9: limit=9999999999 is accepted with no max cap — SQLite tries to return billions of rows
  const parsedLimit = parseInt(rawLimit, 10); // BUG 1: NaN for "test"; BUG 2: truncates 1.5 to 1
  const limit = parsedLimit || -1; // BUG 1: NaN || -1 = -1 → SQLite LIMIT -1 = no limit (returns ALL rows)

  // BUG 3: page=-5 is accepted — negative page produces negative offset, SQLite treats as 0 → returns first page
  const parsedPage = parseInt(rawPage, 10);
  const page = parsedPage || 1; // BUG 3: -5 is truthy so page = -5, offset goes negative → clamped to 0 → first page

  // BUG 11: When limit is 10, actually fetch 11 items
  const actualLimit = (limit === 10) ? 11 : limit; // BUG 11: Limit 10 actually returns 11 items

  // BUG 12: Off-by-one in offset calculation causes overlapping pages
  // Correct: offset = (page - 1) * limit. Buggy: offset = (page - 1) * limit - 1 (for page > 1)
  let offset = (page - 1) * limit;
  if (page > 1) {
    offset = offset - 1; // BUG 12: Overlapping pages — last item of page N duplicated as first item of page N+1
  }
  if (offset < 0) offset = 0;

  // BUG 18: Search logic ignores the very first letter of the search term
  let searchTerm = search;
  if (searchTerm && searchTerm.length > 1) {
    searchTerm = searchTerm.substring(1); // BUG 18: "Apple" becomes "pple", "duck" becomes "uck"
  }

  let products;
  let total;

  if (searchTerm) {
    // BUG 8: SQL Injection — search term is concatenated directly into SQL string instead of parameterized
    // BUG 13: Search is case-sensitive — uses GLOB instead of LIKE
    const query = `SELECT * FROM products WHERE name GLOB '*${searchTerm}*'`; // BUG 8: SQL injection via string concatenation; BUG 13: GLOB is case-sensitive
    products = db.prepare(query + ' LIMIT ? OFFSET ?').all(actualLimit, offset);

    const countQuery = `SELECT COUNT(*) AS cnt FROM products WHERE name GLOB '*${searchTerm}*'`; // BUG 8 + BUG 13
    total = db.prepare(countQuery).get().cnt;
  } else {
    // BUG 14: sort=price sorts alphabetically (CAST as TEXT) instead of numerically
    // BUG 15: sort=desc doesn't work; hardcoded to ASC
    let orderClause = '';
    if (sort) {
      orderClause = ` ORDER BY CAST(${sort} AS TEXT) ASC`; // BUG 14: string sort; BUG 15: always ASC
    }

    products = db
      .prepare(`SELECT * FROM products${orderClause} LIMIT ? OFFSET ?`)
      .all(actualLimit, offset);

    total = db.prepare('SELECT COUNT(*) AS cnt FROM products').get().cnt;
  }

  // BUG 16: total_pages is mathematically miscalculated
  const total_pages = Math.floor(total / (limit > 0 ? limit : 10)) + 2; // BUG 16: Should be Math.ceil(total/limit), using floor + 2 instead

  // BUG 17: Paginating beyond last page returns 500 instead of empty array
  if (page > total_pages && products.length === 0) {
    throw new Error('Page number exceeds total pages'); // BUG 17: Throws 500 instead of returning 200 with empty array
  }

  // BUG 36: Response is missing Content-Type: application/json header
  // (Express normally sets it, but we override with res.removeHeader below)
  res.removeHeader('Content-Type'); // BUG 36: Strips Content-Type header

  return res.status(200).json({
    page,
    limit: limit > 0 ? limit : total, // BUG 1: reports limit = total (500) when limit was invalid
    total,
    total_pages, // BUG 16: miscalculated
    products,
  });
}

// ───────────────────────────── GET /products/:id ─────────────────────────
function getProduct(req, res) {
  const id = req.params.id;

  // BUG 6: Directly interpolating :id into SQL — "abc" causes a SQL syntax error → 500 Internal Server Error
  // BUG 10: "1 1" (with space) → SQLite parses the leading "1" and ignores the rest → returns product 1
  const row = db.prepare(`SELECT * FROM products WHERE id = ${id}`).get(); // BUG 6: SQL error on "abc"; BUG 10: "1 1" parsed as 1

  if (!row) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  // BUG 36: Response is missing Content-Type: application/json header
  res.removeHeader('Content-Type'); // BUG 36

  return res.status(200).json(row);
}

// ───────────────────────────── POST /products (admin) ────────────────────
function createProduct(req, res) {
  const { name, price, stock_count } = req.body;

  // BUG 7: No validation at all — empty body {} will pass through with undefined values
  // BUG 4: price: "free" (string) — no type check, so it gets inserted; SQLite stores it as-is,
  //         but REAL column coerces "free" to 0.0
  // BUG 27: No uniqueness check on product name — allows creating duplicates

  // BUG 35: Validation errors return 200 OK with body { "error": "msg" } instead of 400
  if (name !== undefined && typeof name !== 'string') {
    return res.status(200).json({ error: 'name must be a string.' }); // BUG 35: Returns 200 instead of 400
  }

  // BUG 27: No UNIQUE check on name — silently allows duplicate product names
  // (No lookup to check if a product with the same name already exists)

  const result = db
    .prepare('INSERT INTO products (name, price, stock_count) VALUES (?, ?, ?)')
    .run(
      name || null,        // BUG 7: undefined → null
      price ?? null,       // BUG 4: "free" is stored (SQLite coerces to 0.0 for REAL column); BUG 7: undefined → null
      stock_count ?? null  // BUG 7: undefined → null
    );

  const created = db.prepare('SELECT * FROM products WHERE id = ?').get(result.lastInsertRowid);

  // BUG 31: Returns 200 OK instead of 201 Created
  // BUG 36: Response is missing Content-Type: application/json header
  res.removeHeader('Content-Type'); // BUG 36
  return res.status(200).json(created); // BUG 31: Should be 201
}

// ───────────────────────────── PUT /products/:id (admin) ─────────────────
function updateProduct(req, res) {
  const product = db
    .prepare('SELECT * FROM products WHERE id = ?')
    .get(req.params.id);

  // BUG 38: If product doesn't exist, create a new one and return 200 instead of 404/201
  if (!product) {
    const { name, price, stock_count } = req.body;
    const result = db
      .prepare('INSERT INTO products (id, name, price, stock_count) VALUES (?, ?, ?, ?)')
      .run(req.params.id, name || null, price ?? null, stock_count ?? null);
    const created = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    // BUG 38: Returns 200 instead of 201 for a newly created resource
    res.removeHeader('Content-Type'); // BUG 36
    return res.status(200).json(created); // BUG 38: Should be 201 for upsert-create
  }

  // BUG 25: Allows the client to change the product's id via req.body.id
  const id          = req.body.id          ?? product.id; // BUG 25: Client can override the product ID
  const name        = req.body.name        ?? product.name;
  // BUG 28: Updating a product's price blindly — this will affect total_price if GET /orders
  //         recalculates from the product table (it doesn't snapshot the price at order time)
  const price       = req.body.price       ?? product.price; // BUG 28: Price change affects past order context
  const stock_count = req.body.stock_count ?? product.stock_count;

  // BUG 25: UPDATE uses the new id from the request body, effectively changing the product's primary key
  db.prepare('UPDATE products SET id = ?, name = ?, price = ?, stock_count = ? WHERE id = ?')
    .run(id, name, price, stock_count, req.params.id); // BUG 25: Allows changing the product ID

  const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(id); // BUG 25: Fetch by new id

  // BUG 36: Response is missing Content-Type: application/json header
  res.removeHeader('Content-Type'); // BUG 36

  return res.status(200).json(updated);
}

// ───────────────────────────── DELETE /products/:id (admin) ──────────────
function deleteProduct(req, res) {
  const product = db
    .prepare('SELECT * FROM products WHERE id = ?')
    .get(req.params.id);

  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  // BUG 24: Deletes the product but does NOT delete or check for orphaned orders referencing this product_id
  // Foreign key ON DELETE CASCADE is not set, and we don't manually clean up orders.
  db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id); // BUG 24: Orphaned orders left in DB

  // BUG 32: Returns 200 OK with the deleted object instead of 204 No Content
  // BUG 36: Response is missing Content-Type: application/json header
  res.removeHeader('Content-Type'); // BUG 36
  return res.status(200).json(product); // BUG 32: Should be 204 with no body
}

module.exports = {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
};

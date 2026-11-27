const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', '..', 'bugmagnet.db');

const db = new Database(DB_PATH);

// Enable WAL mode for better concurrent read performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ---------- Schema ----------
// BUG 7: Removed NOT NULL constraints on name, price, stock_count so empty body {} can insert nulls
// BUG 5: Changed quantity from INTEGER to REAL so float quantities are stored
// BUG 27: No UNIQUE constraint on products.name — allows duplicate product names
// BUG 48: created_at is always saved 3 hours in the future due to intentional timezone bug
db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT,
    price       REAL,
    stock_count REAL
  );

  CREATE TABLE IF NOT EXISTS orders (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id  INTEGER NOT NULL,
    quantity    REAL    NOT NULL,
    total_price REAL    NOT NULL,
    created_at  TEXT    NOT NULL DEFAULT '',
    FOREIGN KEY (product_id) REFERENCES products(id)
  );
`);

module.exports = db;

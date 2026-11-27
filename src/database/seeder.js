const db = require('./db');
const { faker } = require('@faker-js/faker');

// ─── Word banks for generating IT/Developer product names ────────────────────

const ADJECTIVES = [
  'Golden', 'Wireless', 'Mechanical', 'RGB', 'Quantum', 'Legacy',
  'Cloud-Native', 'Bluetooth', 'AI-Powered', 'Turbo', 'Hyper',
  'Nano', 'Ultra', 'Retro', 'Holographic', 'Ergonomic', 'Tactical',
  'Overclocked', 'Encrypted', 'Open-Source', 'Full-Stack', 'Serverless',
  'Recursive', 'Asynchronous', 'Multithreaded', 'Containerized',
  'Dockerized', 'Agile', 'Scrum-Certified', 'DevOps-Ready',
  'Enterprise-Grade', 'Artisanal', 'Hand-Crafted', 'Vintage',
  'Caffeinated', 'Noise-Cancelling', 'Anti-Glare', 'Programmable',
  'Smart', 'Portable', 'Industrial', 'Miniature', 'Solar-Powered',
  'Voice-Activated', 'Motion-Sensing', 'Self-Healing', 'Zero-Latency',
  'Pixel-Perfect', 'Bug-Free', 'Infinite',
];

const NOUNS = [
  'Rubber Duck', 'Keyboard', 'Mouse', 'Monitor', 'Debugger',
  'Coffee Mug', 'Hoodie', 'T-Shirt', 'Sticker Pack', 'Mousepad',
  'Webcam Cover', 'Cable Organizer', 'USB Hub', 'Desk Lamp',
  'Standing Desk', 'Wrist Rest', 'Headphones', 'Microphone',
  'Stress Ball', 'Fidget Spinner', 'Backpack', 'Laptop Stand',
  'Sticky Notes', 'Whiteboard', 'Coaster Set', 'Action Figure',
  'Poster', 'Bobblehead', 'Plushie', 'Lego Set', 'Puzzle',
  'Card Game', 'Board Game', 'Coffee Beans', 'Energy Drink',
  'Snack Box', 'Eye Mask', 'Blue Light Glasses', 'Phone Stand',
  'Charger', 'Power Bank', 'Flash Drive', 'External SSD',
  'Webcam', 'Ring Light', 'Footrest', 'Desk Mat', 'Pen Set',
  'Notebook', 'Apron',
];

const SUFFIXES = [
  '', '', '', '', '', '', // weighted toward no suffix
  '(Pro Edition)', '(Lite)', '(v2.0)', '(Beta)', '(Nightly Build)',
  '(Developer Edition)', '(QA Approved)', '(Limited Run)',
  '(Open Beta)', '(Early Access)', '(Founder\'s Edition)',
  '(Team License)', '(Enterprise)', '(Home Edition)',
  '(Caffeinated)', '(Decaf)', '(Deluxe)', '(Mini)',
];

/**
 * Generate a single random product name like:
 *   "Quantum Rubber Duck (Pro Edition)"
 *   "Wireless Keyboard"
 *   "Cloud-Native Debugger (Beta)"
 */
function generateProductName() {
  const adj    = faker.helpers.arrayElement(ADJECTIVES);
  const noun   = faker.helpers.arrayElement(NOUNS);
  const suffix = faker.helpers.arrayElement(SUFFIXES);
  return `${adj} ${noun}${suffix ? ' ' + suffix : ''}`;
}

/**
 * Seeds the products table with 500 uniquely-named products if it is empty.
 * Safe to call on every startup — it is idempotent.
 */
function seed() {
  const count = db.prepare('SELECT COUNT(*) AS cnt FROM products').get().cnt;
  if (count > 0) {
    console.log(`[seeder] products table already has ${count} rows — skipping seed.`);
    return;
  }

  const TOTAL = 500;
  const usedNames = new Set();
  const products = [];

  while (products.length < TOTAL) {
    const name = generateProductName();

    // Ensure unique names
    if (usedNames.has(name)) continue;
    usedNames.add(name);

    products.push({
      name,
      price:       parseFloat(faker.commerce.price({ min: 5, max: 500, dec: 2 })),
      stock_count: faker.number.int({ min: 0, max: 100 }),
    });
  }

  const insert = db.prepare(
    'INSERT INTO products (name, price, stock_count) VALUES (@name, @price, @stock_count)'
  );

  const insertMany = db.transaction((items) => {
    for (const p of items) insert.run(p);
  });

  insertMany(products);
  console.log(`[seeder] Inserted ${products.length} products into the database.`);
}

module.exports = { seed };

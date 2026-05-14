const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.resolve(__dirname, 'data.db');
const db = new Database(dbPath);

function initDb() {
  db.pragma('journal_mode = WAL');
  db.prepare(`
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      quantity REAL NOT NULL,
      unit_price INTEGER NOT NULL,
      brand TEXT NOT NULL,
      gold_type TEXT NOT NULL,
      note TEXT,
      date TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `).run();

  db.prepare(`
    CREATE TABLE IF NOT EXISTS brands (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE
    )
  `).run();

  db.prepare(`
    CREATE TABLE IF NOT EXISTS prices (
      brand TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      buy INTEGER NOT NULL,
      sell INTEGER NOT NULL,
      updated_at TEXT NOT NULL
    )
  `).run();

  const existingBrands = db.prepare('SELECT COUNT(*) AS count FROM brands').get();
  if (existingBrands.count === 0) {
    const insert = db.prepare('INSERT INTO brands (name) VALUES (?)');
    ['SJC', 'PNJ', 'DOJI', 'Bảo Tín Minh Châu'].forEach((name) => insert.run(name));
  }

  const existingPrices = db.prepare('SELECT COUNT(*) AS count FROM prices').get();
  if (existingPrices.count === 0) {
    const insertPrice = db.prepare('INSERT INTO prices (brand, label, buy, sell, updated_at) VALUES (?, ?, ?, ?, datetime(\'now\'))');
    const defaultPrices = [
      { brand: 'SJC', label: 'Vàng miếng SJC', buy: 16200000, sell: 16500000 },
      { brand: 'PNJ', label: 'PNJ', buy: 16120000, sell: 16480000 },
      { brand: 'DOJI', label: 'DOJI', buy: 16180000, sell: 16480000 },
      { brand: 'Bảo Tín Minh Châu', label: 'Bảo Tín Minh Châu', buy: 16050000, sell: 16400000 },
    ];
    defaultPrices.forEach((price) => insertPrice.run(price.brand, price.label, price.buy, price.sell));
  }

  return db;
}

function getDb() {
  return db;
}

module.exports = {
  initDb,
  getDb,
};

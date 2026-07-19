import * as SQLite from 'expo-sqlite';

let db;

export async function getDB() {
  if (!db) {
    db = await SQLite.openDatabaseAsync('cashflow.db');
  }
  return db;
}

export async function setupDatabase() {
  const db = await getDB();

  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS categories (
      name       TEXT PRIMARY KEY,
      color      TEXT NOT NULL,
      darkColor  TEXT NOT NULL,
      icon       TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id           TEXT PRIMARY KEY,
      merchant     TEXT NOT NULL,
      amount       REAL NOT NULL,
      category     TEXT,
      date         TEXT NOT NULL,
      note         TEXT,
      needsTagging INTEGER DEFAULT 0,
      isManual     INTEGER DEFAULT 0,
      FOREIGN KEY (category) REFERENCES categories(name)
    );

    CREATE TABLE IF NOT EXISTS merchant_map (
      merchant  TEXT PRIMARY KEY,
      category  TEXT NOT NULL,
      FOREIGN KEY (category) REFERENCES categories(name)
    );

    CREATE TABLE IF NOT EXISTS settings (
      id                  INTEGER PRIMARY KEY DEFAULT 1,
      userName            TEXT    DEFAULT 'You',
      mode                TEXT    DEFAULT 'automatic',
      stipend             REAL    DEFAULT 0,
      savings             REAL    DEFAULT 0,
      dailyTarget         REAL    DEFAULT 500,
      monthlyThreshold    REAL    DEFAULT 10000,
      categoryThresholds  TEXT    DEFAULT NULL
    );
  `);

  await seedDefaultData(db);
}

async function seedDefaultData(db) {
  const catCount = await db.getFirstAsync('SELECT COUNT(*) as count FROM categories');
  if (catCount.count === 0) {
    await db.runAsync(`INSERT INTO categories VALUES ('Food',      '#1D9E75', '#0F3D2A', '🍔')`);
    await db.runAsync(`INSERT INTO categories VALUES ('Transport', '#378ADD', '#0C2A44', '🚗')`);
    await db.runAsync(`INSERT INTO categories VALUES ('Utilities', '#EF9F27', '#2A2010', '⚡')`);
    await db.runAsync(`INSERT INTO categories VALUES ('Wants',     '#D4537E', '#2A1528', '🛍️')`);
    await db.runAsync(`INSERT INTO categories VALUES ('Groceries', '#7F77DD', '#1E1A2E', '🥬')`);
  }

  const setCount = await db.getFirstAsync('SELECT COUNT(*) as count FROM settings');
  if (setCount.count === 0) {
    await db.runAsync(`INSERT INTO settings (id) VALUES (1)`);
  }

  const txnCount = await db.getFirstAsync('SELECT COUNT(*) as count FROM transactions');
  if (txnCount.count === 0) {
    const today = new Date().toISOString().split('T')[0];

    const d1 = new Date(); d1.setDate(d1.getDate() - 1);
    const d2 = new Date(); d2.setDate(d2.getDate() - 2);
    const d3 = new Date(); d3.setDate(d3.getDate() - 3);
    const yd  = d1.toISOString().split('T')[0];
    const tda = d2.toISOString().split('T')[0];
    const thda = d3.toISOString().split('T')[0];

    const txns = [
      { id: 't1',  merchant: 'Swiggy',     amount: 180, category: 'Food',      date: today, needsTagging: 0 },
      { id: 't2',  merchant: 'Rapido',     amount: 95,  category: 'Transport', date: today, needsTagging: 0 },
      { id: 't3',  merchant: 'Karthik R.', amount: 350, category: null,        date: today, needsTagging: 1 },
      { id: 't4',  merchant: 'BESCOM',     amount: 890, category: 'Utilities', date: yd,    needsTagging: 0 },
      { id: 't5',  merchant: 'Zomato',     amount: 220, category: 'Food',      date: yd,    needsTagging: 0 },
      { id: 't6',  merchant: 'Uber',       amount: 140, category: 'Transport', date: yd,    needsTagging: 0 },
      { id: 't7',  merchant: 'Myntra',     amount: 300, category: 'Wants',     date: tda,   needsTagging: 0 },
      { id: 't8',  merchant: 'Swiggy',     amount: 350, category: 'Food',      date: tda,   needsTagging: 0 },
      { id: 't9',  merchant: 'Rapido',     amount: 210, category: 'Transport', date: thda,  needsTagging: 0 },
      { id: 't10', merchant: 'BigBasket',  amount: 490, category: 'Groceries', date: thda,  needsTagging: 0 },
    ];

    for (const t of txns) {
      await db.runAsync(
        `INSERT INTO transactions (id, merchant, amount, category, date, needsTagging)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [t.id, t.merchant, t.amount, t.category, t.date, t.needsTagging]
      );
    }

    await db.runAsync(`INSERT OR IGNORE INTO merchant_map VALUES ('Swiggy',    'Food')`);
    await db.runAsync(`INSERT OR IGNORE INTO merchant_map VALUES ('Zomato',    'Food')`);
    await db.runAsync(`INSERT OR IGNORE INTO merchant_map VALUES ('BigBasket', 'Groceries')`);
    await db.runAsync(`INSERT OR IGNORE INTO merchant_map VALUES ('Rapido',    'Transport')`);
    await db.runAsync(`INSERT OR IGNORE INTO merchant_map VALUES ('Uber',      'Transport')`);
    await db.runAsync(`INSERT OR IGNORE INTO merchant_map VALUES ('BESCOM',    'Utilities')`);
    await db.runAsync(`INSERT OR IGNORE INTO merchant_map VALUES ('Myntra',    'Wants')`);
  }
}
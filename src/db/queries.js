import { getDB } from './database';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function todayStr() {
  return new Date().toISOString().split('T')[0];
}

function monthBounds() {
  const now   = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString().split('T')[0];
  const end   = new Date(now.getFullYear(), now.getMonth() + 1, 0)
    .toISOString().split('T')[0];
  return { start, end };
}

function weekBounds(offsetWeeks = 0) {
  const now        = new Date();
  const day        = now.getDay(); // 0=Sun, 1=Mon...
  const daysToMon  = day === 0 ? 6 : day - 1;
  const mon        = new Date(now);
  mon.setDate(now.getDate() - daysToMon - offsetWeeks * 7);
  mon.setHours(0, 0, 0, 0);
  const sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  return {
    start: mon.toISOString().split('T')[0],
    end:   sun.toISOString().split('T')[0],
  };
}

// ─── Categories ───────────────────────────────────────────────────────────────

export async function getCategories() {
  const db = await getDB();
  return db.getAllAsync('SELECT * FROM categories ORDER BY name');
}

export async function addCategory(name, color, darkColor, icon) {
  const db = await getDB();
  await db.runAsync(
    'INSERT INTO categories (name, color, darkColor, icon) VALUES (?, ?, ?, ?)',
    [name, color, darkColor, icon]
  );
}

// ─── Transactions ─────────────────────────────────────────────────────────────

export async function getTodayTransactions() {
  const db = await getDB();
  return db.getAllAsync(
    `SELECT t.*, c.color, c.darkColor, c.icon
     FROM transactions t
     LEFT JOIN categories c ON t.category = c.name
     WHERE t.date = ?
     ORDER BY t.id DESC`,
    [todayStr()]
  );
}

export async function getMonthlyData() {
  const db             = await getDB();
  const { start, end } = monthBounds();

  const totalRow = await db.getFirstAsync(
    `SELECT COALESCE(SUM(amount), 0) as total
     FROM transactions
     WHERE date BETWEEN ? AND ?
     AND needsTagging = 0
     AND category IS NOT NULL`,
    [start, end]
  );

  const catSpend = await db.getAllAsync(
    `SELECT t.category, COALESCE(SUM(t.amount), 0) as spent,
            c.color, c.darkColor, c.icon
     FROM transactions t
     LEFT JOIN categories c ON t.category = c.name
     WHERE t.date BETWEEN ? AND ?
     AND t.needsTagging = 0
     AND t.category IS NOT NULL
     GROUP BY t.category`,
    [start, end]
  );

  const merchants = await db.getAllAsync(
    `SELECT t.merchant,
            COUNT(*) as txnCount,
            SUM(t.amount) as total,
            t.category,
            c.color, c.darkColor, c.icon
     FROM transactions t
     LEFT JOIN categories c ON t.category = c.name
     WHERE t.date BETWEEN ? AND ?
     AND t.needsTagging = 0
     GROUP BY t.merchant
     ORDER BY total DESC
     LIMIT 5`,
    [start, end]
  );

  const allTransactions = await db.getAllAsync(
    `SELECT t.*, c.color, c.darkColor, c.icon
     FROM transactions t
     LEFT JOIN categories c ON t.category = c.name
     WHERE t.date BETWEEN ? AND ?
     AND t.needsTagging = 0
     AND t.category IS NOT NULL
     ORDER BY t.date DESC`,
    [start, end]
  );

  const daysIn = new Date().getDate();

  return { total: totalRow.total, daysIn, catSpend, merchants, allTransactions };
}

export async function getWeekTransactions(offsetWeeks = 0) {
  const db             = await getDB();
  const { start, end } = weekBounds(offsetWeeks);

  const txns = await db.getAllAsync(
    `SELECT t.*, c.color, c.darkColor, c.icon
     FROM transactions t
     LEFT JOIN categories c ON t.category = c.name
     WHERE t.date BETWEEN ? AND ?
     ORDER BY t.date DESC, t.id DESC`,
    [start, end]
  );

  const grouped = {};
  for (const t of txns) {
    if (!grouped[t.date]) grouped[t.date] = [];
    grouped[t.date].push(t);
  }

  const catTotals = await db.getAllAsync(
    `SELECT t.category, SUM(t.amount) as amount, c.color
     FROM transactions t
     LEFT JOIN categories c ON t.category = c.name
     WHERE t.date BETWEEN ? AND ?
     AND t.needsTagging = 0
     AND t.category IS NOT NULL
     GROUP BY t.category
     ORDER BY amount DESC`,
    [start, end]
  );

  const weekTotal = catTotals.reduce((s, c) => s + c.amount, 0);

  return { grouped, catTotals, weekTotal, start, end };
}

export async function saveTransaction({ merchant, amount, category, note, needsTagging, isManual }) {
  const db   = await getDB();
  const id   = `txn_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const date = todayStr();
  await db.runAsync(
    `INSERT INTO transactions (id, merchant, amount, category, date, note, needsTagging, isManual)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, merchant, amount, category ?? null, date, note ?? null, needsTagging ? 1 : 0, isManual ? 1 : 0]
  );
  return id;
}

export async function tagTransaction(id, category, note) {
  const db = await getDB();
  await db.runAsync(
    `UPDATE transactions SET category = ?, note = ?, needsTagging = 0 WHERE id = ?`,
    [category, note ?? null, id]
  );
  const txn = await db.getFirstAsync('SELECT merchant FROM transactions WHERE id = ?', [id]);
  if (txn?.merchant) {
    await saveMerchantMap(txn.merchant, category);
  }
}

export async function removeTransaction(id) {
  const db = await getDB();
  await db.runAsync('DELETE FROM transactions WHERE id = ?', [id]);
}

// ─── Merchant memory ──────────────────────────────────────────────────────────

export async function getMerchantCategory(merchant) {
  const db  = await getDB();
  const row = await db.getFirstAsync(
    'SELECT category FROM merchant_map WHERE merchant = ?',
    [merchant]
  );
  return row?.category ?? null;
}

export async function saveMerchantMap(merchant, category) {
  const db = await getDB();
  await db.runAsync(
    'INSERT OR REPLACE INTO merchant_map (merchant, category) VALUES (?, ?)',
    [merchant, category]
  );
}

// ─── Settings ─────────────────────────────────────────────────────────────────

export async function getSettings() {
  const db = await getDB();
  return db.getFirstAsync('SELECT * FROM settings WHERE id = 1');
}

export async function saveSettings(updates) {
  const db     = await getDB();
  const fields = Object.keys(updates).map(k => `${k} = ?`).join(', ');
  const values = Object.values(updates);
  await db.runAsync(`UPDATE settings SET ${fields} WHERE id = 1`, values);
}

export async function getCategoryThresholds() {
  const db  = await getDB();
  const row = await db.getFirstAsync(
    'SELECT categoryThresholds FROM settings WHERE id = 1'
  );
  if (!row?.categoryThresholds) {
    return { Food: 3000, Transport: 2000, Utilities: 1000, Wants: 2000, Groceries: 1500 };
  }
  return JSON.parse(row.categoryThresholds);
}

export async function saveCategoryThresholds(thresholds) {
  const db = await getDB();
  await db.runAsync(
    'UPDATE settings SET categoryThresholds = ? WHERE id = 1',
    [JSON.stringify(thresholds)]
  );
}
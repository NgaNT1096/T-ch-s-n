const express = require('express');
const cors = require('cors');
const multer = require('multer');
const xlsx = require('xlsx');
const path = require('path');
const { initDb, getDb } = require('./db');

const app = express();
const upload = multer();
const db = initDb();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function parseNumber(value) {
  if (typeof value === 'string') {
    return Number(value.replace(/[^0-9.-]/g, '')) || 0;
  }
  return Number(value) || 0;
}

app.get('/api/price', (req, res) => {
  const rows = db.prepare('SELECT * FROM prices').all();
  const prices = {};
  rows.forEach((row) => {
    prices[row.brand] = {
      label: row.label,
      buy: row.buy,
      sell: row.sell,
    };
  });
  res.json({ prices });
});

app.put('/api/price', (req, res) => {
  const { brand, buy, sell } = req.body;
  if (!brand || buy === undefined || sell === undefined) {
    return res.status(400).json({ message: 'Thiếu dữ liệu: brand, buy, sell' });
  }

  const stmt = db.prepare(`
    INSERT OR REPLACE INTO prices (brand, label, buy, sell, updated_at)
    VALUES (?, (SELECT label FROM prices WHERE brand = ?), ?, ?, datetime('now'))
  `);
  stmt.run(brand, brand, parseNumber(buy), parseNumber(sell));
  res.json({ message: 'Đã cập nhật giá vàng' });
});

app.get('/api/transactions', (req, res) => {
  const rows = db.prepare('SELECT * FROM transactions ORDER BY date DESC, id DESC').all();
  res.json({ transactions: rows });
});

app.get('/api/dashboard', (req, res) => {
  const rows = db.prepare('SELECT * FROM transactions').all();
  const prices = db.prepare('SELECT * FROM prices').all();
  const priceMap = {};
  prices.forEach((p) => {
    priceMap[p.brand] = p.buy;
  });

  const totalQuantity = rows.reduce((sum, item) => sum + item.quantity * (item.type === 'Bán ra' ? -1 : 1), 0);
  const totalCost = rows.reduce((sum, item) => sum + item.quantity * item.unit_price * (item.type === 'Mua vào' ? 1 : -1), 0);
  const valuation = rows.reduce((sum, item) => {
    const price = priceMap[item.brand] || item.unit_price;
    return sum + item.quantity * price * (item.type === 'Mua vào' ? 1 : -1);
  }, 0);
  const profit = valuation - totalCost;
  const profitPercent = totalCost ? Number(((profit / Math.abs(totalCost)) * 100).toFixed(2)) : 0;

  res.json({
    totalQuantity,
    totalCost,
    valuation,
    profit,
    profitPercent,
    transactionCount: rows.length,
  });
});

app.post('/api/transactions', (req, res) => {
  const { type, quantity, unit_price, brand, gold_type, note, date } = req.body;
  if (!type || !quantity || !unit_price || !brand || !gold_type || !date) {
    return res.status(400).json({ message: 'Thiếu dữ liệu bắt buộc' });
  }

  const stmt = db.prepare(`
    INSERT INTO transactions (type, quantity, unit_price, brand, gold_type, note, date, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
  `);
  const info = stmt.run(type, parseNumber(quantity), parseNumber(unit_price), brand, gold_type, note || '', date);
  const transaction = db.prepare('SELECT * FROM transactions WHERE id = ?').get(info.lastInsertRowid);
  res.json({ transaction });
});

app.put('/api/transactions/:id', (req, res) => {
  const id = Number(req.params.id);
  const { type, quantity, unit_price, brand, gold_type, note, date } = req.body;
  if (!id || !type || !quantity || !unit_price || !brand || !gold_type || !date) {
    return res.status(400).json({ message: 'Thiếu dữ liệu bắt buộc' });
  }

  const stmt = db.prepare(`
    UPDATE transactions
    SET type = ?, quantity = ?, unit_price = ?, brand = ?, gold_type = ?, note = ?, date = ?
    WHERE id = ?
  `);
  const result = stmt.run(type, parseNumber(quantity), parseNumber(unit_price), brand, gold_type, note || '', date, id);

  if (result.changes === 0) {
    return res.status(404).json({ message: 'Không tìm thấy giao dịch' });
  }

  const transaction = db.prepare('SELECT * FROM transactions WHERE id = ?').get(id);
  res.json({ transaction });
});

app.delete('/api/transactions/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!id) {
    return res.status(400).json({ message: 'ID giao dịch không hợp lệ' });
  }

  const result = db.prepare('DELETE FROM transactions WHERE id = ?').run(id);
  if (result.changes === 0) {
    return res.status(404).json({ message: 'Không tìm thấy giao dịch' });
  }

  res.json({ message: 'Đã xóa giao dịch' });
});

app.post('/api/import/excel', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Không tìm thấy file import' });
  }

  const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = xlsx.utils.sheet_to_json(sheet, { defval: '' });
  const preview = rows.map((row) => ({
    date: row['Ngày'] || row['Date'] || '',
    type: row['Loại giao dịch'] || row['Type'] || row['Giao dịch'] || '',
    quantity: parseNumber(row['Số lượng'] || row['Quantity'] || row['Khối lượng'] || ''),
    unit_price: parseNumber(row['Đơn giá'] || row['Price'] || row['Đơn giá (VND)'] || ''),
    brand: row['Thương hiệu'] || row['Brand'] || 'SJC',
    gold_type: row['Loại vàng'] || row['Gold type'] || 'Vàng miếng SJC',
    note: row['Ghi chú'] || row['Note'] || '',
  }));

  res.json({ preview });
});

app.post('/api/import/transactions', (req, res) => {
  const { transactions } = req.body;
  if (!Array.isArray(transactions)) {
    return res.status(400).json({ message: 'Dữ liệu không đúng định dạng' });
  }

  const insert = db.prepare(`
    INSERT INTO transactions (type, quantity, unit_price, brand, gold_type, note, date, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
  `);
  const imported = [];

  db.transaction(() => {
    transactions.forEach((item) => {
      if (!item.type || !item.quantity || !item.unit_price || !item.brand || !item.gold_type || !item.date) {
        return;
      }
      const info = insert.run(item.type, parseNumber(item.quantity), parseNumber(item.unit_price), item.brand, item.gold_type, item.note || '', item.date);
      imported.push({ id: info.lastInsertRowid, ...item });
    });
  })();

  res.json({ imported });
});

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`Backend chạy tại http://localhost:${port}`);
});

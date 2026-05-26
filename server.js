// server.js
const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const path = require('path');

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Инициализация базы данных
const db = new Database('actions.db');
db.pragma('journal_mode = WAL');

// Создание таблицы, если её нет
db.exec(`
  CREATE TABLE IF NOT EXISTS actions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_address TEXT NOT NULL,
    action_type TEXT NOT NULL,
    amount TEXT,
    tx_hash TEXT,
    details TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Логирование действия
app.post('/log', (req, res) => {
  const { user, action, amount, txHash, details } = req.body;
  
  if (!user || !action) {
    return res.status(400).json({ error: 'Missing required fields: user, action' });
  }

  const stmt = db.prepare(
    'INSERT INTO actions (user_address, action_type, amount, tx_hash, details) VALUES (?, ?, ?, ?, ?)'
  );
  const info = stmt.run(user, action, amount || null, txHash || null, details || null);
  
  console.log(`[LOG] ${action} by ${user} – id: ${info.lastInsertRowid}`);
  res.json({ success: true, id: info.lastInsertRowid });
});

// Получение логов (опционально)
app.get('/logs', (req, res) => {
  const logs = db.prepare('SELECT * FROM actions ORDER BY timestamp DESC LIMIT 100').all();
  res.json(logs);
});

app.listen(PORT, () => {
  console.log(`Logging server running on http://localhost:${PORT}`);
});
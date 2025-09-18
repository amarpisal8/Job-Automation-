const { LowSync } = require('lowdb');
const { JSONFileSync } = require('lowdb/node');
const path = require('path');
const fs = require('fs');

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initialize LowDB
const adapter = new JSONFileSync(DB_FILE);
const db = new LowSync(adapter, { alerts: [] });
db.read();

// Seed defaults if empty
if (!db.data || !Array.isArray(db.data.alerts)) {
    db.data = { alerts: [] };
    db.write();
}

module.exports = db;



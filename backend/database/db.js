const Database = require("better-sqlite3");
const fs = require("fs");
const path = require("path");

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, "bloodconnect.db");
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);

// Create donors table
db.exec(`
    CREATE TABLE IF NOT EXISTS donors (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        age INTEGER NOT NULL,
        bloodGroup TEXT NOT NULL,
        contact TEXT NOT NULL,
        city TEXT NOT NULL,
        available INTEGER DEFAULT 1
    );
`);

// Create blood requests table
db.exec(`
    CREATE TABLE IF NOT EXISTS requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        patient TEXT NOT NULL,
        bloodGroup TEXT NOT NULL,
        hospital TEXT NOT NULL,
        city TEXT NOT NULL,
        contact TEXT NOT NULL
    );
`);

console.log("BloodConnect database connected successfully.");

module.exports = db;

const { Pool } = require("pg");

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
    throw new Error("DATABASE_URL is required. Set it to the Neon PostgreSQL connection string.");
}

const pool = new Pool({
    connectionString,
    ssl: true,
    connectionTimeoutMillis: 10000,
    max: 5
});

pool.on("error", error => {
    console.error("Unexpected PostgreSQL connection error:", error);
});

async function initializeDatabase() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS donors (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            age INTEGER NOT NULL CHECK (age BETWEEN 18 AND 65),
            blood_group TEXT NOT NULL,
            contact TEXT NOT NULL,
            city TEXT NOT NULL,
            available BOOLEAN NOT NULL DEFAULT TRUE
        );
    `);
    await pool.query(`
        CREATE TABLE IF NOT EXISTS requests (
            id BIGSERIAL PRIMARY KEY,
            patient TEXT NOT NULL,
            blood_group TEXT NOT NULL,
            hospital TEXT NOT NULL,
            city TEXT NOT NULL,
            contact TEXT NOT NULL
        );
    `);

    console.log("BloodConnect PostgreSQL database connected successfully.");
}

module.exports = { pool, initializeDatabase };

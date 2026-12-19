const express = require("express");
const cors = require("cors");
const crypto = require("crypto");
const { pool, initializeDatabase } = require("./database/db");

const app = express();
const PORT = process.env.PORT || 8080;
let databaseReady = false;

const frontendOrigins = new Set(
    (process.env.FRONTEND_ORIGINS || "https://aabdulmnan95.github.io")
        .split(",").map(origin => origin.trim()).filter(Boolean)
);
app.use(cors({
    origin(origin, callback) {
        if (!origin || process.env.NODE_ENV !== "production" || frontendOrigins.has(origin)) {
            return callback(null, true);
        }
        return callback(null, false);
    }
}));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

const adminSessions = new Map();
const SESSION_TTL_MS = 30 * 60 * 1000;

const validGroups = [
    "A+", "A-", "B+", "B-",
    "AB+", "AB-", "O+", "O-"
];

// Health check
app.get("/api/health", async (req, res) => {
    try {
        await pool.query("SELECT 1");
        res.json({
            status: "BloodConnect server is running",
            database: "connected"
        });
    } catch (error) {
        console.error("Database health check failed:", error);
        res.status(503).json({ error: "Database is temporarily unavailable." });
    }
});

// Admin login
app.post("/api/admin/login", (req, res) => {
    const password = req.body.password;
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminPassword) {
        return res.status(500).json({
            error: "Admin password is not configured."
        });
    }

    const providedPassword = typeof password === "string" ? Buffer.from(password) : Buffer.alloc(0);
    const configuredPassword = Buffer.from(adminPassword);
    if (providedPassword.length !== configuredPassword.length ||
        !crypto.timingSafeEqual(providedPassword, configuredPassword)) {
        return res.status(401).json({
            error: "Incorrect admin password."
        });
    }

    const token = crypto.randomBytes(32).toString("hex");
    adminSessions.set(token, Date.now() + SESSION_TTL_MS);

    res.json({
        message: "Login successful.",
        token
    });
});

// Admin authentication
function verifyAdmin(req, res, next) {
    const match = /^Bearer ([a-f0-9]{64})$/i.exec(req.get("authorization") || "");
    const expiresAt = match && adminSessions.get(match[1]);
    if (!expiresAt || expiresAt <= Date.now()) {
        if (match) adminSessions.delete(match[1]);
        return res.status(401).json({
            error: "Admin login required."
        });
    }

    next();
}

// Admin logout
app.post("/api/admin/logout", verifyAdmin, (req, res) => {
    const token = req.get("authorization").slice("Bearer ".length);
    adminSessions.delete(token);
    res.json({ message: "Logged out successfully." });
});

// Admin-only records (include contact details).
app.get("/api/admin/donors", verifyAdmin, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT id, name, age, blood_group AS "bloodGroup", contact, city, available
            FROM donors
            ORDER BY LOWER(name), name
        `);
        res.json({ donors: result.rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Unable to load donor records." });
    }
});

app.get("/api/admin/requests", verifyAdmin, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT patient, blood_group AS "bloodGroup", hospital, city, contact
            FROM requests
            ORDER BY id DESC
        `);
        res.json({ requests: result.rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Unable to load blood requests." });
    }
});

// Register donor
app.post("/api/donors", async (req, res) => {
    const {
        id, name, age, bloodGroup,
        contact, city, available
    } = req.body;

    const donorAge = Number(age);
    const group = String(bloodGroup || "").toUpperCase();

    if (
        typeof id !== "string" || !id.trim() || id.trim().length > 64 ||
        typeof name !== "string" || !name.trim() || name.trim().length > 120 ||
        typeof contact !== "string" || !contact.trim() || contact.trim().length > 40 ||
        typeof city !== "string" || !city.trim() || city.trim().length > 120 ||
        !Number.isInteger(donorAge) ||
        donorAge < 18 || donorAge > 65 ||
        !validGroups.includes(group)
    ) {
        return res.status(400).json({
            error: "Please enter valid details. Age must be 18–65."
        });
    }

    try {
        await pool.query(`
            INSERT INTO donors
                (id, name, age, blood_group, contact, city, available)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
        `, [
            id.trim(),
            name.trim(),
            donorAge,
            group,
            contact.trim(),
            city.trim(),
            available === "0" || available === false ? false : true
        ]);

        res.status(201).json({ message: "Donor registered successfully." });
    } catch (error) {
        if (error.code === "23505") {
            return res.status(400).json({ error: "This donor ID already exists." });
        }

        console.error(error);
        res.status(500).json({ error: "Unable to register donor." });
    }
});

// Search donors
app.get("/api/donors", async (req, res) => {
    const group = String(req.query.group || "").toUpperCase();
    const city = String(req.query.city || "").trim();

    if (group && !validGroups.includes(group)) {
        return res.status(400).json({ error: "Select a valid blood group." });
    }
    if (city.length > 120) {
        return res.status(400).json({ error: "City search is too long." });
    }

    const conditions = ["available = TRUE"];
    const values = [];
    if (group) {
        values.push(group);
        conditions.push(`blood_group = $${values.length}`);
    }
    if (city) {
        values.push(`%${city}%`);
        conditions.push(`city ILIKE $${values.length}`);
    }

    try {
        const result = await pool.query(`
            SELECT id, name, age, blood_group AS "bloodGroup", city, available
            FROM donors
            WHERE ${conditions.join(" AND ")}
            ORDER BY LOWER(name), name
        `, values);
        res.json({ donors: result.rows });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Unable to search donors." });
    }
});

// Submit blood request
app.post("/api/requests", async (req, res) => {
    const {
        patient, bloodGroup,
        hospital, city, contact
    } = req.body;

    const group = String(bloodGroup || "").toUpperCase();

    if (
        typeof patient !== "string" || !patient.trim() || patient.trim().length > 120 ||
        typeof hospital !== "string" || !hospital.trim() || hospital.trim().length > 160 ||
        typeof city !== "string" || !city.trim() || city.trim().length > 120 ||
        typeof contact !== "string" || !contact.trim() || contact.trim().length > 40 ||
        !validGroups.includes(group)
    ) {
        return res.status(400).json({
            error: "Please complete all fields and select a valid blood group."
        });
    }

    try {
        await pool.query(`
            INSERT INTO requests (patient, blood_group, hospital, city, contact)
            VALUES ($1, $2, $3, $4, $5)
        `, [
            patient.trim(),
            group,
            hospital.trim(),
            city.trim(),
            contact.trim()
        ]);

        res.status(201).json({ message: "Blood request submitted successfully." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Unable to submit blood request." });
    }
});

async function startServer() {
    await initializeDatabase();
    const server = app.listen(PORT, "0.0.0.0", () => {
        console.log(`BloodConnect server running on port ${PORT}`);
    });

    for (const signal of ["SIGINT", "SIGTERM"]) {
        process.once(signal, () => {
            server.close(() => {
                pool.end().finally(() => process.exit(0));
            });
        });
    }
}

startServer().catch(error => {
    console.error("BloodConnect server failed to start:", error);
    process.exit(1);
});

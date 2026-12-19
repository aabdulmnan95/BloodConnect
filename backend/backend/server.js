const express = require("express");
const cors = require("cors");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

let donors = [];
let requests = [];

const adminSessions = new Set();

const validGroups = [
    "A+", "A-", "B+", "B-",
    "AB+", "AB-", "O+", "O-"
];

// Health check
app.get("/api/health", (req, res) => {
    res.json({
        status: "BloodConnect server is running"
    });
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

    if (
        typeof password !== "string" ||
        password.length !== adminPassword.length ||
        !crypto.timingSafeEqual(
            Buffer.from(password),
            Buffer.from(adminPassword)
        )
    ) {
        return res.status(401).json({
            error: "Incorrect admin password."
        });
    }

    const token = crypto.randomBytes(32).toString("hex");

    adminSessions.add(token);

    res.json({
        message: "Login successful.",
        token: token
    });
});

// Admin authentication
function verifyAdmin(req, res, next) {
    const token = req.headers.authorization || "";
    const cleanToken = token.replace("Bearer ", "");

    if (!adminSessions.has(cleanToken)) {
        return res.status(401).json({
            error: "Admin login required."
        });
    }

    next();
}

// Admin dashboard
app.get("/api/admin/dashboard", verifyAdmin, (req, res) => {
    res.json({
        totalDonors: donors.length,
        availableDonors: donors.filter(d => d.available).length,
        totalRequests: requests.length,
        donors: donors,
        requests: requests
    });
});

// Admin logout
app.post("/api/admin/logout", verifyAdmin, (req, res) => {
    const token = req.headers.authorization.replace("Bearer ", "");

    adminSessions.delete(token);

    res.json({
        message: "Logged out successfully."
    });
});

// Register donor
app.post("/api/donors", (req, res) => {
    const {
        id, name, age, bloodGroup,
        contact, city, available
    } = req.body;

    const donorAge = Number(age);
    const group = String(bloodGroup || "").toUpperCase();

    if (
        !id || !name || !contact || !city ||
        !Number.isInteger(donorAge) ||
        donorAge < 18 || donorAge > 65 ||
        !validGroups.includes(group)
    ) {
        return res.status(400).json({
            error: "Please enter valid details. Age must be 18–65."
        });
    }

    if (donors.some(d =>
        d.id.toLowerCase() === id.toLowerCase()
    )) {
        return res.status(400).json({
            error: "This donor ID already exists."
        });
    }

    donors.push({
        id,
        name,
        age: donorAge,
        bloodGroup: group,
        contact,
        city,
        available: available === "1"
    });

    res.status(201).json({
        message: "Donor registered successfully."
    });
});

// Search donors
app.get("/api/donors", (req, res) => {
    const group = String(req.query.group || "").toUpperCase();
    const city = String(req.query.city || "").toLowerCase();

    const results = donors
        .filter(d => d.available)
        .filter(d => !group || d.bloodGroup === group)
        .filter(d => !city || d.city.toLowerCase().includes(city))
        .map(({ contact, ...publicDonor }) => publicDonor);

    res.json({
        donors: results
    });
});

// Submit blood request
app.post("/api/requests", (req, res) => {
    const {
        patient, bloodGroup,
        hospital, city, contact
    } = req.body;

    const group = String(bloodGroup || "").toUpperCase();

    if (
        !patient || !hospital || !city ||
        !contact || !validGroups.includes(group)
    ) {
        return res.status(400).json({
            error: "Please complete all fields and select a valid blood group."
        });
    }

    requests.push({
        patient,
        bloodGroup: group,
        hospital,
        city,
        contact
    });

    res.status(201).json({
        message: "Blood request submitted successfully."
    });
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
    console.log(`BloodConnect server running on port ${PORT}`);
});

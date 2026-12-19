const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

let donors = [];
let requests = [];

const validGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

app.get("/api/health", (req, res) => {
    res.json({ status: "BloodConnect JavaScript server is running" });
});

app.post("/api/donors", (req, res) => {
    const { id, name, age, bloodGroup, contact, city, available } = req.body;

    const donorAge = Number(age);
    const group = String(bloodGroup || "").toUpperCase();

    if (!id || !name || !contact || !city ||
        !Number.isInteger(donorAge) || donorAge < 18 ||
        donorAge > 65 || !validGroups.includes(group)) {
        return res.status(400).json({
            error: "Please enter valid details. Age must be 18–65."
        });
    }

    if (donors.some(d => d.id.toLowerCase() === id.toLowerCase())) {
        return res.status(400).json({
            error: "This donor ID already exists."
        });
    }

    donors.push({
        id, name, age: donorAge, bloodGroup: group,
        contact, city, available: available === "1"
    });

    res.status(201).json({
        message: "Donor registered successfully."
    });
});

app.get("/api/donors", (req, res) => {
    const group = String(req.query.group || "").toUpperCase();
    const city = String(req.query.city || "").toLowerCase();

    const results = donors
        .filter(d => d.available)
        .filter(d => !group || d.bloodGroup === group)
        .filter(d => !city || d.city.toLowerCase().includes(city))
        .map(({ contact, ...publicDonor }) => publicDonor);

    res.json({ donors: results });
});

app.post("/api/requests", (req, res) => {
    const { patient, bloodGroup, hospital, city, contact } = req.body;
    const group = String(bloodGroup || "").toUpperCase();

    if (!patient || !hospital || !city || !contact ||
        !validGroups.includes(group)) {
        return res.status(400).json({
            error: "Please complete all fields and select a valid blood group."
        });
    }

    requests.push({ patient, bloodGroup: group, hospital, city, contact });

    res.status(201).json({
        message: "Blood request submitted successfully."
    });
});

app.listen(PORT, "0.0.0.0", () => {
    console.log(`BloodConnect server running on port ${PORT}`);
});

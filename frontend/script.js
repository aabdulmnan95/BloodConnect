const API = "https://bloodconnect-v7tj.onrender.com";

async function api(path, options = {}) {
    const response = await fetch(API + path, {
        ...options,
        headers: {
            "Content-Type": "application/x-www-form-urlencoded"
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Something went wrong.");
    }

    return data;
}

function formData(form) {
    const values = new URLSearchParams();
    new FormData(form).forEach((value, key) => {
        values.append(key, value);
    });
    return values.toString();
}

function message(id, text, success) {
    const el = document.getElementById(id);
    if (el) {
        el.textContent = text;
        el.className = "form-message " + (success ? "success" : "error");
    }
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, ch => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[ch]));
}

// Donor Registration
const donorForm = document.getElementById("donorForm");

if (donorForm) {
    donorForm.addEventListener("submit", async event => {
        event.preventDefault();

        const values = new URLSearchParams(formData(donorForm));

        values.set(
            "available",
            donorForm.elements.available.checked ? "1" : "0"
        );

        try {
            const result = await api("/api/donors", {
                method: "POST",
                body: values.toString()
            });

            message("donorMessage", result.message, true);
            donorForm.reset();

        } catch (error) {
            message("donorMessage", error.message, false);
        }
    });
}

// Blood Requests
const requestForm = document.getElementById("requestForm");

if (requestForm) {
    requestForm.addEventListener("submit", async event => {
        event.preventDefault();

        try {
            const result = await api("/api/requests", {
                method: "POST",
                body: formData(requestForm)
            });

            message("requestMessage", result.message, true);
            requestForm.reset();

        } catch (error) {
            message("requestMessage", error.message, false);
        }
    });
}

// Donor Search
const searchButton = document.getElementById("searchButton");

if (searchButton) {
    searchButton.addEventListener("click", loadSearch);
    loadSearch();
}

async function loadSearch() {
    const results = document.getElementById("searchResults");

    if (!results) return;

    const group = document.getElementById("searchGroup").value;
    const city = document.getElementById("searchCity").value.trim();

    const params = new URLSearchParams({ group, city });

    results.textContent = "Searching...";

    try {
        const data = await api("/api/donors?" + params.toString());

        if (!data.donors.length) {
            results.textContent = "No matching donors found.";
            return;
        }

        results.innerHTML = data.donors.map(d => `
            <article class="result-card">
                <div>
                    <h3>${escapeHtml(d.name)}</h3>
                    <p>${escapeHtml(d.city)} · ${escapeHtml(d.id)}</p>
                </div>
                <span class="blood-badge">
                    ${escapeHtml(d.bloodGroup)}
                </span>
            </article>
        `).join("");

    } catch (error) {
        results.textContent = "Could not connect to the JavaScript server.";
    }
}

// Admin Dashboard
const refreshAdmin = document.getElementById("refreshAdmin");

if (refreshAdmin) {
    refreshAdmin.addEventListener("click", () => {
        message("adminDonors", "Admin dashboard is not connected yet.", false);
    });
}

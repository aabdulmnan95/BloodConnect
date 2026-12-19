const API = "https://bloodconnect-v7tj.onrender.com";
function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function(char) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[char];
    });
}
// DONOR REGISTRATION

const donorForm = document.getElementById("donorForm");

if (donorForm) {
    donorForm.addEventListener("submit", async function(e) {
        e.preventDefault();

        const formData = new FormData(donorForm);

        const donorData = {
            id: formData.get("id"),
            name: formData.get("name"),
            age: formData.get("age"),
            bloodGroup: formData.get("bloodGroup"),
            contact: formData.get("contact"),
            city: formData.get("city"),
            available: formData.get("available") ? "1" : "0"
        };

        const message = document.getElementById("donorMessage");

        try {
            message.textContent = "Registering donor...";

            const response = await fetch(API + "/api/donors", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(donorData)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Registration failed.");
            }

            message.textContent = "Donor registered successfully!";
            donorForm.reset();

        } catch (error) {
            message.textContent = error.message;
        }
    });
}
// ADMIN DASHBOARD

const adminLoginForm = document.getElementById("adminLoginForm");

if (adminLoginForm) {

    const loginSection = document.getElementById("loginSection");
    const dashboardSection = document.getElementById("dashboardSection");
    const loginMessage = document.getElementById("loginMessage");
    const adminMessage = document.getElementById("adminMessage");

    async function adminFetch(path, token) {
        const response = await fetch(API + path, {
            headers: {
                "Authorization": token
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Request failed.");
        }

        return data;
    }

    async function loadAdminDashboard() {
        const token = sessionStorage.getItem("adminToken");

        try {
            const data = await adminFetch("/api/admin/dashboard", token);

            document.getElementById("totalDonors").textContent =
                data.totalDonors;

            document.getElementById("availableDonors").textContent =
                data.availableDonors;

            document.getElementById("totalRequests").textContent =
                data.totalRequests;

            const donorTable = document.getElementById("adminDonors");
            const requestTable = document.getElementById("adminRequests");

            donorTable.innerHTML = `
                <table>
                    <tr>
                        <th>ID</th>
                        <th>Name</th>
                        <th>Age</th>
                        <th>Blood Group</th>
                        <th>City</th>
                        <th>Availability</th>
                    </tr>
                    ${data.donors.map(d => `
                        <tr>
                            <td>${escapeHtml(d.id)}</td>
                            <td>${escapeHtml(d.name)}</td>
                            <td>${escapeHtml(d.age)}</td>
                            <td>${escapeHtml(d.bloodGroup)}</td>
                            <td>${escapeHtml(d.city)}</td>
                            <td>${d.available ? "Available" : "Unavailable"}</td>
                        </tr>
                    `).join("")}
                </table>
            `;

            requestTable.innerHTML = `
                <table>
                    <tr>
                        <th>Patient</th>
                        <th>Blood Group</th>
                        <th>Hospital</th>
                        <th>City</th>
                    </tr>
                    ${data.requests.map(r => `
                        <tr>
                            <td>${escapeHtml(r.patient)}</td>
                            <td>${escapeHtml(r.bloodGroup)}</td>
                            <td>${escapeHtml(r.hospital)}</td>
                            <td>${escapeHtml(r.city)}</td>
                        </tr>
                    `).join("")}
                </table>
            `;

            if (data.donors.length === 0) {
                donorTable.textContent = "No donor records found.";
            }

            if (data.requests.length === 0) {
                requestTable.textContent = "No blood requests found.";
            }

        } catch (error) {
            sessionStorage.removeItem("adminToken");
            loginSection.style.display = "block";
            dashboardSection.style.display = "none";
            loginMessage.textContent = error.message;
        }
    }

    adminLoginForm.addEventListener("submit", async function(e) {
        e.preventDefault();

        loginMessage.textContent = "Checking login...";

        try {
            const password =
                document.getElementById("adminPassword").value;

            const response = await fetch(API + "/api/admin/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded"
                },
                body: new URLSearchParams({ password })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Login failed.");
            }

            sessionStorage.setItem("adminToken", data.token);

            loginSection.style.display = "none";
            dashboardSection.style.display = "block";

            adminLoginForm.reset();

            await loadAdminDashboard();

        } catch (error) {
            loginMessage.textContent = error.message;
        }
    });

    document.getElementById("refreshAdmin").addEventListener(
        "click", loadAdminDashboard
    );

    document.getElementById("logoutAdmin").addEventListener(
        "click", async function() {

            const token = sessionStorage.getItem("adminToken");

            try {
                await fetch(API + "/api/admin/logout", {
                    method: "POST",
                    headers: {
                        "Authorization": token
                    }
                });
            } catch (error) {
                console.log(error);
            }

            sessionStorage.removeItem("adminToken");

            dashboardSection.style.display = "none";
            loginSection.style.display = "block";
            loginMessage.textContent = "Logged out successfully.";
        }
    );
}

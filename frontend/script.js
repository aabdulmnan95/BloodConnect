const API = "http://localhost:8080";
const ADMIN_TOKEN_KEY = "bloodconnectAdminToken";

async function api(path, options = {}) {
  const headers = { "Content-Type": "application/x-www-form-urlencoded", ...(options.headers || {}) };
  const token = localStorage.getItem(ADMIN_TOKEN_KEY);
  if (token && path.startsWith("/api/admin/")) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(API + path, {
    headers,
    ...options
  });
  const data = await response.json();
  if (!response.ok || data.error) {
    const error = new Error(data.error || "Something went wrong.");
    error.status = response.status;
    throw error;
  }
  return data;
}
function formData(form) {
  const values = new URLSearchParams();
  new FormData(form).forEach((value, key) => values.append(key, value));
  return values.toString();
}
function message(id, text, ok) {
  const el = document.getElementById(id);
  if (el) { el.textContent = text; el.className = "form-message " + (ok ? "success" : "error"); }
}

const donorForm = document.getElementById("donorForm");
if (donorForm) {
  donorForm.addEventListener("submit", async event => {
    event.preventDefault();
    const values = new URLSearchParams(formData(donorForm));
    values.set("available", donorForm.elements.available.checked ? "1" : "0");
    try {
      const result = await api("/api/donors", { method: "POST", body: values.toString() });
      message("donorMessage", result.message, true);
      donorForm.reset();
    } catch (error) { message("donorMessage", error.message + " Is the Node server running?", false); }
  });
}

const requestForm = document.getElementById("requestForm");
if (requestForm) {
  requestForm.addEventListener("submit", async event => {
    event.preventDefault();
    try {
      const result = await api("/api/requests", { method: "POST", body: formData(requestForm) });
      message("requestMessage", result.message, true);
      requestForm.reset();
    } catch (error) { message("requestMessage", error.message + " Is the C++ server running?", false); }
  });
}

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
  results.innerHTML = '<p class="muted">Searching...</p>';
  try {
    const data = await api("/api/donors?" + params.toString());
    if (!data.donors.length) { results.innerHTML = '<p class="muted">No matching available donors were found.</p>'; return; }
    results.innerHTML = data.donors.map(d => `
      <article class="result-card">
        <div><h3>${escapeHtml(d.name)}</h3><p>${escapeHtml(d.city)} · ${escapeHtml(d.id)}</p></div>
        <span class="blood-badge">${escapeHtml(d.bloodGroup)}</span>
      </article>`).join("");
  } catch (error) { results.innerHTML = '<p class="error">Could not connect to the Node server. Start it and refresh.</p>'; }
}

const refreshAdmin = document.getElementById("refreshAdmin");
const adminLoginForm = document.getElementById("adminLoginForm");
const adminDashboard = document.getElementById("adminDashboard");
const adminLogout = document.getElementById("adminLogout");
if (refreshAdmin) refreshAdmin.addEventListener("click", loadAdmin);
if (adminLoginForm) {
  adminLoginForm.addEventListener("submit", async event => {
    event.preventDefault();
    const password = adminLoginForm.elements.password.value;
    try {
      const result = await api("/api/admin/login", { method: "POST", body: new URLSearchParams({ password }).toString() });
      localStorage.setItem(ADMIN_TOKEN_KEY, result.token);
      adminLoginForm.reset();
      message("adminLoginMessage", "Login successful.", true);
      await loadAdmin();
    } catch (error) { message("adminLoginMessage", error.message, false); }
  });
}
if (adminLogout) adminLogout.addEventListener("click", async () => {
  try { await api("/api/admin/logout", { method: "POST" }); } catch (_) { /* Clear a token that may have expired. */ }
  localStorage.removeItem(ADMIN_TOKEN_KEY);
  showAdminLogin();
});
if (adminLoginForm) {
  if (localStorage.getItem(ADMIN_TOKEN_KEY)) loadAdmin();
  else showAdminLogin();
}
async function loadAdmin() {
  try {
    const [donorData, requestData] = await Promise.all([api("/api/admin/donors"), api("/api/admin/requests")]);
    document.getElementById("totalDonors").textContent = donorData.donors.length;
    document.getElementById("availableDonors").textContent = donorData.donors.filter(d => d.available).length;
    document.getElementById("totalRequests").textContent = requestData.requests.length;
    document.getElementById("adminDonors").innerHTML = table(["ID","Name","Age","Group","Contact","City","Available"], donorData.donors.map(d => [d.id,d.name,d.age,d.bloodGroup,d.contact,d.city,d.available ? "Yes" : "No"]));
    document.getElementById("adminRequests").innerHTML = table(["Patient","Group","Hospital","City","Contact"], requestData.requests.map(r => [r.patient,r.bloodGroup,r.hospital,r.city,r.contact]));
    adminLoginForm.hidden = true;
    adminDashboard.hidden = false;
  } catch (error) {
    if (error.status === 401) localStorage.removeItem(ADMIN_TOKEN_KEY);
    showAdminLogin(error.status === 401 ? "Please sign in to view the dashboard." : `${error.message} Check that the Node server is running.`);
  }
}
function showAdminLogin(text = "") {
  if (!adminLoginForm) return;
  adminDashboard.hidden = true;
  adminLoginForm.hidden = false;
  if (text) message("adminLoginMessage", text, false);
}
function table(headers, rows) {
  if (!rows.length) return '<p class="muted">No records yet.</p>';
  return `<table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(v=>`<td>${escapeHtml(String(v))}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
function escapeHtml(value) {
  return value.replace(/[&<>"']/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[ch]));
}

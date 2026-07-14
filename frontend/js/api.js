/* Shared fetch helper for the Compass frontend (vanilla JS, no framework). */
const API_BASE = "/api";

function getToken() {
  return localStorage.getItem("compass_token");
}

function getUser() {
  try {
    return JSON.parse(localStorage.getItem("compass_user") || "null");
  } catch {
    return null;
  }
}

function setSession(token, user) {
  localStorage.setItem("compass_token", token);
  localStorage.setItem("compass_user", JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem("compass_token");
  localStorage.removeItem("compass_user");
}

async function api(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (res.status === 401) {
    clearSession();
    if (!location.pathname.endsWith("index.html") && location.pathname !== "/") {
      location.href = "index.html";
    }
  }

  if (!res.ok) {
    const message = (data && data.message) || `Request failed (${res.status})`;
    throw new Error(message);
  }

  return data;
}

/* Guard for pages that require a logged-in user. Call at top of each protected page's script. */
function requireAuth() {
  if (!getToken()) {
    location.href = "index.html";
    return false;
  }
  return true;
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str ?? "";
  return div.innerHTML;
}

/* Formats a task's dueDate for display. Shows the time too whenever it's not
   exactly midnight, so tasks created with a specific time (not just a date)
   read naturally, e.g. "Jul 20, 2026, 2:30 PM" vs "Jul 20, 2026". */
function formatDueDateTime(dueDate) {
  const d = new Date(dueDate);
  const isMidnight = d.getHours() === 0 && d.getMinutes() === 0;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(isMidnight ? {} : { hour: "numeric", minute: "2-digit" }),
  });
}

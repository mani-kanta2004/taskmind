/* Builds the shared top navigation into #topbar-root on every protected page. */
function renderNav(activePage) {
  const root = document.getElementById("topbar-root");
  if (!root) return;
  const user = getUser();

  const links = [
    { href: "dashboard.html", label: "Dashboard", key: "dashboard" },
    { href: "tasks.html", label: "Tasks", key: "tasks" },
    { href: "calendar.html", label: "Calendar", key: "calendar" },
    { href: "notes.html", label: "Notes", key: "notes" },
  ];

  root.innerHTML = `
    <div class="topbar">
      <a href="dashboard.html" class="brand" style="text-decoration:none;">
        ${roseSvg()}
        Compass
      </a>
      <nav class="nav-links">
        ${links
          .map(
            (l) =>
              `<a href="${l.href}" class="${l.key === activePage ? "active" : ""}">${l.label}</a>`
          )
          .join("")}
      </nav>
      <div class="nav-right">
        <form id="navSearchForm" style="display:flex; align-items:center;">
          <input type="text" id="navSearchInput" placeholder="Search..." class="nav-search-input" />
        </form>
        <span class="user-chip">${user ? escapeHtml(user.name) : ""}</span>
        <button class="btn-ghost-small" id="logoutBtn">Log out</button>
      </div>
    </div>
  `;

  document.getElementById("logoutBtn").addEventListener("click", () => {
    clearSession();
    location.href = "index.html";
  });

  const navSearchForm = document.getElementById("navSearchForm");
  navSearchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = document.getElementById("navSearchInput").value.trim();
    if (q) location.href = `search.html?q=${encodeURIComponent(q)}`;
  });
}

function roseSvg(size = 30) {
  return `<svg class="rose" width="${size}" height="${size}" viewBox="0 0 30 30" xmlns="http://www.w3.org/2000/svg">
    <circle cx="15" cy="15" r="13" fill="none" stroke="#c8973f" stroke-width="1.2" opacity="0.7"/>
    <g class="needle">
      <path d="M15 4 L18 15 L15 26 L12 15 Z" fill="#c8973f"/>
      <path d="M15 4 L18 15 L15 15 Z" fill="#e3bd76"/>
    </g>
    <circle cx="15" cy="15" r="2" fill="#101d2f"/>
  </svg>`;
}

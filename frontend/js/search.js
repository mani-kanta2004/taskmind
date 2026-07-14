(function () {
  if (!requireAuth()) return;
  renderNav(null);

  const queryHeading = document.getElementById("queryHeading");
  const resultsEl = document.getElementById("searchResults");

  const params = new URLSearchParams(location.search);
  const q = (params.get("q") || "").trim();

  const navInput = document.getElementById("navSearchInput");
  if (navInput) navInput.value = q;

  if (!q) {
    queryHeading.textContent = "Search";
    resultsEl.innerHTML = `<div class="empty-state">Type something in the search box above to look through your tasks and notes.</div>`;
    return;
  }

  queryHeading.textContent = `Results for "${q}"`;

  function taskItem(t) {
    return `
      <div class="search-result-item ${t.priority}">
        <h4>${escapeHtml(t.title)}</h4>
        ${t.description ? `<p>${escapeHtml(t.description)}</p>` : ""}
        <p style="margin-top:6px; font-family:var(--font-mono); font-size:0.72rem;">${t.status} · ${t.priority} priority</p>
      </div>`;
  }

  function noteItem(n) {
    return `
      <div class="search-result-item">
        <h4>${escapeHtml(n.title)}</h4>
        ${n.body ? `<p>${escapeHtml(n.body.slice(0, 160))}${n.body.length > 160 ? "…" : ""}</p>` : ""}
      </div>`;
  }

  (async () => {
    try {
      const { tasks, notes } = await api(`/search?q=${encodeURIComponent(q)}`);

      if (!tasks.length && !notes.length) {
        resultsEl.innerHTML = `<div class="empty-state">Nothing matched "${escapeHtml(q)}". Try a different word.</div>`;
        return;
      }

      resultsEl.innerHTML = `
        ${
          tasks.length
            ? `<div class="search-section">
                <h3>Tasks (${tasks.length})</h3>
                <div class="search-result-list">${tasks.map(taskItem).join("")}</div>
              </div>`
            : ""
        }
        ${
          notes.length
            ? `<div class="search-section">
                <h3>Notes (${notes.length})</h3>
                <div class="search-result-list">${notes.map(noteItem).join("")}</div>
              </div>`
            : ""
        }
      `;
    } catch (err) {
      resultsEl.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  })();
})();

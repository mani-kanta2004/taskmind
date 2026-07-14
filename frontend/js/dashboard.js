(async function () {
  if (!requireAuth()) return;
  renderNav("dashboard");

  function dial(value, max, colorVar = "--brass") {
    const r = 34;
    const c = 2 * Math.PI * r;
    const pct = max ? Math.min(value / max, 1) : 0;
    const offset = c - pct * c;
    return `
      <div class="dial">
        <svg width="84" height="84" viewBox="0 0 84 84">
          <circle class="track" cx="42" cy="42" r="${r}"></circle>
          <circle class="fill" cx="42" cy="42" r="${r}"
            style="stroke:var(${colorVar}); stroke-dasharray:${c}; stroke-dashoffset:${offset};"></circle>
        </svg>
        <div class="label">${value}</div>
      </div>`;
  }

  function statCard(title, lbl, value, max, colorVar) {
    return `
      <div class="card stat-card">
        ${dial(value, max, colorVar)}
        <div class="stat-meta">
          <div class="num">${value}${title === "Completion" ? "%" : ""}</div>
          <div class="lbl">${lbl}</div>
        </div>
      </div>`;
  }

  try {
    const [{ total, byStatus, byPriority, overdue, completionRate }, { tasks }] = await Promise.all([
      api("/tasks/stats"),
      api("/tasks"),
    ]);

    document.getElementById("statCards").innerHTML = [
      statCard("Total", "Total tasks charted", total, Math.max(total, 1), "--teal"),
      statCard("Completion", "Course completion", completionRate, 100, "--brass"),
      statCard("Overdue", "Tasks off schedule", overdue, Math.max(total, 1), "--rust"),
    ].join("");

    const priorities = ["high", "medium", "low"];
    const maxP = Math.max(...priorities.map((p) => byPriority[p] || 0), 1);
    document.getElementById("priorityBars").innerHTML = priorities
      .map((p) => {
        const count = byPriority[p] || 0;
        const width = Math.round((count / maxP) * 100);
        return `
          <div class="bar-row">
            <span class="tag">${p}</span>
            <div class="bar-track"><div class="bar-fill ${p}" style="width:${width}%"></div></div>
            <span class="count">${count}</span>
          </div>`;
      })
      .join("");

    const recent = tasks.slice(0, 5);
    document.getElementById("recentTasks").innerHTML = recent.length
      ? recent
          .map(
            (t) => `
        <div class="task-card ${t.priority}" style="margin-top:8px;">
          <div class="row">
            <h4 style="margin:0;">${escapeHtml(t.title)}</h4>
            <span class="pill ${t.source === "ai" ? "ai" : ""}">${t.source === "ai" ? "AI" : t.status}</span>
          </div>
        </div>`
          )
          .join("")
      : `<div class="empty-state">No tasks yet. <a href="tasks.html">Chart your first course →</a></div>`;
  } catch (err) {
    document.getElementById("statCards").innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
  }
})();

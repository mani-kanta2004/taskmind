(function () {
  if (!requireAuth()) return;
  renderNav("calendar");

  const monthLabel = document.getElementById("monthLabel");
  const calGrid = document.getElementById("calGrid");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const todayBtn = document.getElementById("todayBtn");

  const overlay = document.getElementById("modalOverlay");
  const dayModalTitle = document.getElementById("dayModalTitle");
  const dayTaskForm = document.getElementById("dayTaskForm");
  const dayAlert = document.getElementById("dayAlert");
  const dayExistingTasks = document.getElementById("dayExistingTasks");
  const cancelDayBtn = document.getElementById("cancelDayBtn");

  const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  let cursor = new Date();
  cursor.setDate(1);
  let allTasks = [];
  let selectedDateStr = null;

  function fmtKey(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function isSameDay(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  async function loadTasks() {
    try {
      const { tasks } = await api("/tasks");
      allTasks = tasks.filter((t) => t.dueDate);
      render();
    } catch (err) {
      calGrid.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  function tasksForDay(d) {
    return allTasks.filter((t) => isSameDay(new Date(t.dueDate), d));
  }

  function render() {
    monthLabel.textContent = cursor.toLocaleDateString(undefined, { month: "long", year: "numeric" });

    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = firstDay.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date();

    let html = DOW.map((d) => `<div class="cal-dow">${d}</div>`).join("");

    for (let i = 0; i < startOffset; i++) {
      html += `<div class="cal-cell outside"></div>`;
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      const dayTasks = tasksForDay(d);
      const isToday = isSameDay(d, today);
      const shown = dayTasks.slice(0, 3);
      const extra = dayTasks.length - shown.length;

      html += `
        <div class="cal-cell ${isToday ? "today" : ""} ${dayTasks.length ? "has-tasks" : ""}" data-date="${fmtKey(d)}">
          <span class="cal-date">${day}</span>
          ${shown.map((t) => `<div class="cal-task-chip ${t.priority}" title="${escapeHtml(t.title)} — ${formatDueDateTime(t.dueDate)}">${escapeHtml(t.title)}</div>`).join("")}
          ${extra > 0 ? `<span class="cal-more">+${extra} more</span>` : ""}
        </div>`;
    }

    calGrid.innerHTML = html;

    document.querySelectorAll(".cal-cell[data-date]").forEach((cell) => {
      cell.addEventListener("click", () => openDayModal(cell.dataset.date));
    });
  }

  function openDayModal(dateStr) {
    selectedDateStr = dateStr;
    const niceDate = new Date(dateStr + "T00:00:00").toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
    });
    dayModalTitle.textContent = niceDate;
    dayAlert.innerHTML = "";
    dayTaskForm.reset();
    document.getElementById("dTime").value = "09:00";

    const existing = allTasks.filter((t) => fmtKey(new Date(t.dueDate)) === dateStr);
    dayExistingTasks.innerHTML = existing.length
      ? `<div style="font-size:0.8rem; color:var(--muted); margin-bottom:8px;">Already on this day:</div>` +
        existing
          .map(
            (t) => `
            <div class="task-card ${t.priority}" style="margin-top:6px;">
              <h4 style="margin:0;">${escapeHtml(t.title)}</h4>
              <p style="font-family:var(--font-mono); font-size:0.72rem; margin:4px 0 0;">${formatDueDateTime(t.dueDate)}</p>
            </div>`
          )
          .join("")
      : "";

    overlay.style.display = "flex";
  }

  function closeModal() {
    overlay.style.display = "none";
  }
  cancelDayBtn.addEventListener("click", closeModal);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeModal();
  });

  dayTaskForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    dayAlert.innerHTML = "";
    const title = document.getElementById("dTitle").value.trim();
    const priority = document.getElementById("dPriority").value;
    const time = document.getElementById("dTime").value || "09:00";
    const dueDate = `${selectedDateStr}T${time}`;
    try {
      await api("/tasks", { method: "POST", body: { title, priority, dueDate } });
      closeModal();
      loadTasks();
    } catch (err) {
      dayAlert.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  });

  prevBtn.addEventListener("click", () => {
    cursor.setMonth(cursor.getMonth() - 1);
    render();
  });
  nextBtn.addEventListener("click", () => {
    cursor.setMonth(cursor.getMonth() + 1);
    render();
  });
  todayBtn.addEventListener("click", () => {
    cursor = new Date();
    cursor.setDate(1);
    render();
  });

  loadTasks();
})();

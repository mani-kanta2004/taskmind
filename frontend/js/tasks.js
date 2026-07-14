(function () {
  if (!requireAuth()) return;
  renderNav("tasks");

  const cols = {
    backlog: document.getElementById("colBacklog"),
    "in-progress": document.getElementById("colProgress"),
    done: document.getElementById("colDone"),
  };
  const counts = {
    backlog: document.getElementById("countBacklog"),
    "in-progress": document.getElementById("countProgress"),
    done: document.getElementById("countDone"),
  };

  const expandedSubtasks = new Set();
  const priorityFilter = document.getElementById("priorityFilter");
  const overlay = document.getElementById("modalOverlay");
  const newTaskBtn = document.getElementById("newTaskBtn");
  const cancelTaskBtn = document.getElementById("cancelTaskBtn");
  const taskForm = document.getElementById("taskForm");
  const taskAlert = document.getElementById("taskAlert");

  function openModal() {
    taskForm.reset();
    taskAlert.innerHTML = "";
    overlay.style.display = "flex";
  }
  function closeModal() {
    overlay.style.display = "none";
  }
  newTaskBtn.addEventListener("click", openModal);
  cancelTaskBtn.addEventListener("click", closeModal);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeModal();
  });

  function taskCardHtml(t) {
    const subtasks = t.subtasks || [];
    const doneCount = subtasks.filter((s) => s.done).length;
    return `
      <div class="task-card ${t.priority}" data-id="${t._id}">
        <div class="row">
          <h4>${escapeHtml(t.title)}</h4>
          <span class="pill ${t.source === "ai" ? "ai" : ""}">${t.source === "ai" ? "AI" : t.priority}</span>
        </div>
        ${t.description ? `<p>${escapeHtml(t.description)}</p>` : ""}
        ${t.dueDate ? `<p style="font-family:var(--font-mono); font-size:0.72rem;">Due ${formatDueDateTime(t.dueDate)}</p>` : ""}

        <div class="subtask-block" data-id="${t._id}">
          <button type="button" class="subtaskToggleBtn" data-id="${t._id}" style="background:none;border:none;padding:0;font-family:var(--font-mono);font-size:0.72rem;color:var(--muted);cursor:pointer;">
            ${subtasks.length ? `☑ ${doneCount}/${subtasks.length} subtasks` : "+ add checklist"}
          </button>
          <div class="subtaskList" data-id="${t._id}" style="display:${expandedSubtasks.has(t._id) ? "block" : "none"}; margin-top:8px;">
            ${subtasks
              .map(
                (s) => `
              <div class="row" style="margin-bottom:4px;">
                <label style="display:flex; align-items:center; gap:6px; font-size:0.82rem; ${s.done ? "text-decoration:line-through; color:var(--muted);" : ""}">
                  <input type="checkbox" class="subtaskCheck" data-id="${t._id}" data-sub="${s._id}" ${s.done ? "checked" : ""} />
                  ${escapeHtml(s.title)}
                </label>
                <button type="button" class="icon-btn subtaskDelete" data-id="${t._id}" data-sub="${s._id}" title="Remove">✕</button>
              </div>`
              )
              .join("")}
            <div class="row" style="gap:6px; margin-top:6px;">
              <input type="text" class="subtaskInput" data-id="${t._id}" placeholder="Add a step..." style="flex:1; padding:6px 8px; border-radius:6px; border:1px solid var(--parchment-2); font-size:0.8rem;" />
              <button type="button" class="icon-btn subtaskAdd" data-id="${t._id}" title="Add">＋</button>
            </div>
          </div>
        </div>

        <div class="row" style="margin-top:10px;">
          <select class="statusSelect" data-id="${t._id}">
            <option value="backlog" ${t.status === "backlog" ? "selected" : ""}>Backlog</option>
            <option value="in-progress" ${t.status === "in-progress" ? "selected" : ""}>In progress</option>
            <option value="done" ${t.status === "done" ? "selected" : ""}>Done</option>
          </select>
          <div class="task-actions">
            <button class="icon-btn deleteBtn" data-id="${t._id}" title="Delete task">✕</button>
          </div>
        </div>
      </div>`;
  }

  async function loadTasks() {
    const priority = priorityFilter.value;
    const query = priority ? `?priority=${priority}` : "";
    try {
      const { tasks } = await api(`/tasks${query}`);
      Object.values(cols).forEach((c) => (c.innerHTML = ""));
      const grouped = { backlog: [], "in-progress": [], done: [] };
      tasks.forEach((t) => grouped[t.status].push(t));

      Object.keys(grouped).forEach((status) => {
        counts[status].textContent = grouped[status].length;
        cols[status].innerHTML = grouped[status].length
          ? grouped[status].map(taskCardHtml).join("")
          : `<div class="empty-state">Nothing here.</div>`;
      });

      document.querySelectorAll(".statusSelect").forEach((sel) => {
        sel.addEventListener("change", async (e) => {
          const id = e.target.dataset.id;
          try {
            await api(`/tasks/${id}`, { method: "PUT", body: { status: e.target.value } });
            loadTasks();
          } catch (err) {
            alert(err.message);
          }
        });
      });

      document.querySelectorAll(".deleteBtn").forEach((btn) => {
        btn.addEventListener("click", async (e) => {
          const id = e.target.dataset.id;
          if (!confirm("Delete this task?")) return;
          try {
            await api(`/tasks/${id}`, { method: "DELETE" });
            loadTasks();
          } catch (err) {
            alert(err.message);
          }
        });
      });

      document.querySelectorAll(".subtaskToggleBtn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          const id = e.target.dataset.id;
          const list = document.querySelector(`.subtaskList[data-id="${id}"]`);
          if (!list) return;
          const nowOpen = list.style.display === "none";
          list.style.display = nowOpen ? "block" : "none";
          if (nowOpen) expandedSubtasks.add(id);
          else expandedSubtasks.delete(id);
        });
      });

      document.querySelectorAll(".subtaskCheck").forEach((box) => {
        box.addEventListener("change", async (e) => {
          const id = e.target.dataset.id;
          const subId = e.target.dataset.sub;
          expandedSubtasks.add(id);
          try {
            await api(`/tasks/${id}/subtasks/${subId}`, { method: "PATCH", body: { done: e.target.checked } });
            loadTasks();
          } catch (err) {
            alert(err.message);
          }
        });
      });

      document.querySelectorAll(".subtaskDelete").forEach((btn) => {
        btn.addEventListener("click", async (e) => {
          const id = e.target.dataset.id;
          const subId = e.target.dataset.sub;
          expandedSubtasks.add(id);
          try {
            await api(`/tasks/${id}/subtasks/${subId}`, { method: "DELETE" });
            loadTasks();
          } catch (err) {
            alert(err.message);
          }
        });
      });

      document.querySelectorAll(".subtaskAdd").forEach((btn) => {
        btn.addEventListener("click", async (e) => {
          const id = e.target.dataset.id;
          const input = document.querySelector(`.subtaskInput[data-id="${id}"]`);
          const title = input.value.trim();
          if (!title) return;
          expandedSubtasks.add(id);
          try {
            await api(`/tasks/${id}/subtasks`, { method: "POST", body: { title } });
            loadTasks();
          } catch (err) {
            alert(err.message);
          }
        });
      });

      document.querySelectorAll(".subtaskInput").forEach((input) => {
        input.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            document.querySelector(`.subtaskAdd[data-id="${input.dataset.id}"]`).click();
          }
        });
      });
    } catch (err) {
      cols.backlog.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  priorityFilter.addEventListener("change", loadTasks);

  taskForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    taskAlert.innerHTML = "";
    const title = document.getElementById("tTitle").value.trim();
    const description = document.getElementById("tDesc").value.trim();
    const priority = document.getElementById("tPriority").value;
    const dueDate = document.getElementById("tDue").value || undefined;

    try {
      await api("/tasks", { method: "POST", body: { title, description, priority, dueDate } });
      closeModal();
      loadTasks();
    } catch (err) {
      taskAlert.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  });

  loadTasks();
})();

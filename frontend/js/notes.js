(function () {
  if (!requireAuth()) return;
  renderNav("notes");

  const grid = document.getElementById("notesGrid");
  const overlay = document.getElementById("modalOverlay");
  const newNoteBtn = document.getElementById("newNoteBtn");
  const cancelNoteBtn = document.getElementById("cancelNoteBtn");
  const noteForm = document.getElementById("noteForm");
  const noteAlert = document.getElementById("noteAlert");

  function openModal() {
    noteForm.reset();
    noteAlert.innerHTML = "";
    overlay.style.display = "flex";
  }
  function closeModal() {
    overlay.style.display = "none";
  }
  newNoteBtn.addEventListener("click", openModal);
  cancelNoteBtn.addEventListener("click", closeModal);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeModal();
  });

  function noteCardHtml(n) {
    return `
      <div class="note-card ${n.pinned ? "pinned" : ""}" data-id="${n._id}">
        <button class="pin" data-id="${n._id}" title="Pin note">★</button>
        <h4>${escapeHtml(n.title)}</h4>
        <p>${escapeHtml(n.body)}</p>
        <div class="row">
          <button class="icon-btn deleteNoteBtn" data-id="${n._id}">Delete</button>
        </div>
      </div>`;
  }

  async function loadNotes() {
    try {
      const { notes } = await api("/notes");
      grid.innerHTML = notes.length
        ? notes.map(noteCardHtml).join("")
        : `<div class="empty-state">No notes yet. Jot something down →</div>`;

      document.querySelectorAll(".pin").forEach((btn) => {
        btn.addEventListener("click", async (e) => {
          const id = e.target.dataset.id;
          const card = e.target.closest(".note-card");
          const currentlyPinned = card.classList.contains("pinned");
          try {
            await api(`/notes/${id}`, { method: "PUT", body: { pinned: !currentlyPinned } });
            loadNotes();
          } catch (err) {
            alert(err.message);
          }
        });
      });

      document.querySelectorAll(".deleteNoteBtn").forEach((btn) => {
        btn.addEventListener("click", async (e) => {
          const id = e.target.dataset.id;
          if (!confirm("Delete this note?")) return;
          try {
            await api(`/notes/${id}`, { method: "DELETE" });
            loadNotes();
          } catch (err) {
            alert(err.message);
          }
        });
      });
    } catch (err) {
      grid.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  }

  noteForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    noteAlert.innerHTML = "";
    const title = document.getElementById("nTitle").value.trim();
    const body = document.getElementById("nBody").value.trim();
    try {
      await api("/notes", { method: "POST", body: { title, body } });
      closeModal();
      loadNotes();
    } catch (err) {
      noteAlert.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
    }
  });

  loadNotes();
})();

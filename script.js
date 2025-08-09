// script.js
// Complete JS for BugTrackr - Create / Read / Update / Delete + Status + localStorage

const FORM_ID = "bugForm";
const STORAGE_KEY = "bugtrackr_bugs";

let bugs = [];           // in-memory list
let editId = null;       // if not null, we're editing this bug id

// --- Helpers ---
function saveToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bugs));
}

function loadFromStorage() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      bugs = JSON.parse(raw);
    } catch (e) {
      console.error("Failed to parse storage, resetting.", e);
      bugs = [];
      saveToStorage();
    }
  } else {
    bugs = [];
  }
}

function formatDate(ts) {
  const d = new Date(ts);
  return d.toLocaleString();
}

function getStatusClass(status) {
  switch (status) {
    case "Open": return "status-open";
    case "In Progress": return "status-progress";
    case "Closed": return "status-closed";
    default: return "";
  }
}

function generateId() {
  // simple unique id
  return Date.now() + "-" + Math.floor(Math.random() * 1000);
}

// --- UI / Render ---
function renderTable() {
  const tbody = document.querySelector("#bugTable tbody");
  if (!tbody) return;
  tbody.innerHTML = "";

  // show newest first
  const list = [...bugs].sort((a, b) => b.createdAt - a.createdAt);

  list.forEach(bug => {
    const tr = document.createElement("tr");

    // Title
    const titleTd = document.createElement("td");
    titleTd.textContent = bug.title;
    tr.appendChild(titleTd);

    // Description
    const descTd = document.createElement("td");
    descTd.textContent = bug.description;
    tr.appendChild(descTd);

    // Severity
    const sevTd = document.createElement("td");
    sevTd.textContent = bug.severity;
    tr.appendChild(sevTd);

    // Assigned To
    const assignedTd = document.createElement("td");
    assignedTd.textContent = bug.assignedTo;
    tr.appendChild(assignedTd);

    // Status (dropdown)
    const statusTd = document.createElement("td");
    const select = document.createElement("select");
    ["Open", "In Progress", "Closed"].forEach(s => {
      const opt = document.createElement("option");
      opt.value = s;
      opt.textContent = s;
      if (s === bug.status) opt.selected = true;
      select.appendChild(opt);
    });
    select.className = getStatusClass(bug.status);
    select.addEventListener("change", (e) => {
      bug.status = e.target.value;
      saveToStorage();
      renderTable();
    });
    statusTd.appendChild(select);
    tr.appendChild(statusTd);

    // Created at
    const timeTd = document.createElement("td");
    timeTd.textContent = formatDate(bug.createdAt);
    tr.appendChild(timeTd);

    // Actions
    const actionsTd = document.createElement("td");

    const editBtn = document.createElement("button");
    editBtn.textContent = "Edit";
    editBtn.className = "action-edit";
    editBtn.addEventListener("click", () => startEdit(bug.id));
    actionsTd.appendChild(editBtn);

    const delBtn = document.createElement("button");
    delBtn.textContent = "Delete";
    delBtn.className = "action-delete";
    delBtn.addEventListener("click", () => {
      if (confirm("Are you sure you want to delete this bug?")) {
        deleteBug(bug.id);
      }
    });
    actionsTd.appendChild(delBtn);

    tr.appendChild(actionsTd);

    tbody.appendChild(tr);
  });
}

// --- CRUD operations ---
function addBug(payload) {
  const newBug = {
    id: generateId(),
    title: payload.title,
    description: payload.description,
    severity: payload.severity,
    assignedTo: payload.assignedTo,
    status: payload.status || "Open",
    createdAt: Date.now()
  };
  bugs.push(newBug);
  saveToStorage();
  renderTable();
}

function updateBug(id, payload) {
  const idx = bugs.findIndex(b => b.id === id);
  if (idx === -1) return false;
  bugs[idx] = {
    ...bugs[idx],
    title: payload.title,
    description: payload.description,
    severity: payload.severity,
    assignedTo: payload.assignedTo,
    // keep status and createdAt
  };
  saveToStorage();
  renderTable();
  return true;
}

function deleteBug(id) {
  bugs = bugs.filter(b => b.id !== id);
  saveToStorage();
  renderTable();
}

// --- Edit flow ---
function startEdit(id) {
  const bug = bugs.find(b => b.id === id);
  if (!bug) return;
  editId = id;

  // populate form fields
  document.getElementById("bugTitle").value = bug.title;
  document.getElementById("bugDesc").value = bug.description;
  document.getElementById("bugSeverity").value = bug.severity;
  document.getElementById("bugAssigned").value = bug.assignedTo;

  // change submit button text to "Update"
  const submitBtn = document.querySelector(`#${FORM_ID} button[type="submit"]`);
  if (submitBtn) submitBtn.textContent = "Update Bug";

  // scroll to form (nice UX)
  document.getElementById(FORM_ID).scrollIntoView({ behavior: "smooth" });
}

function cancelEdit() {
  editId = null;
  document.getElementById(FORM_ID).reset();
  const submitBtn = document.querySelector(`#${FORM_ID} button[type="submit"]`);
  if (submitBtn) submitBtn.textContent = "Submit Bug";
}

// --- Validation ---
function validateForm(values) {
  const errors = [];
  if (!values.title || values.title.trim().length === 0) errors.push("Title is required.");
  if (!values.description || values.description.trim().length === 0) errors.push("Description is required.");
  if (!values.severity || ["Low", "Medium", "High"].indexOf(values.severity) === -1) errors.push("Select a valid severity.");
  if (!values.assignedTo || values.assignedTo.trim().length === 0) errors.push("Assigned To is required.");
  // boundary checks (example): title max 200 chars, description max 2000 chars
  if (values.title && values.title.length > 200) errors.push("Title must be 200 characters or fewer.");
  if (values.description && values.description.length > 2000) errors.push("Description must be 2000 characters or fewer.");
  return errors;
}

// --- Form submit handler ---
function setupForm() {
  const form = document.getElementById(FORM_ID);
  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const values = {
      title: document.getElementById("bugTitle").value.trim(),
      description: document.getElementById("bugDesc").value.trim(),
      severity: document.getElementById("bugSeverity").value,
      assignedTo: document.getElementById("bugAssigned").value.trim()
    };

    const errors = validateForm(values);
    if (errors.length > 0) {
      alert("Please fix the following:\n- " + errors.join("\n- "));
      return;
    }

    if (editId) {
      const ok = updateBug(editId, values);
      if (!ok) {
        alert("Failed to update – item not found.");
      } else {
        cancelEdit();
      }
    } else {
      addBug(values);
      form.reset();
    }
  });

  // Optional: Add cancel edit shortcut (Esc clears form)
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape" && editId) {
      if (confirm("Cancel editing?")) cancelEdit();
    }
  });
}

// --- Init ---
function initApp() {
  loadFromStorage();
  setupForm();
  renderTable();
}

// run on page load
document.addEventListener("DOMContentLoaded", initApp);

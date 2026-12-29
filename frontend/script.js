// ---------- Page elements ----------
const $ = (id) => document.getElementById(id);
const form = $("task-form");
const taskList = $("task-list");

let tasks = [];

// ---------- Data functions (talk to the Flask API) ----------
const API_URL =
  location.hostname === "localhost" || location.hostname === "127.0.0.1"
    ? "http://127.0.0.1:5000/api/tasks"
    : "https://student-task-manager-1whe.onrender.com/api/tasks";

async function request(url, options = {}) {
  let response;
  try {
    response = await fetch(url, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
  } catch (error) {
    throw new Error("Cannot reach the server. Is the backend running?");
  }

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.error || "Something went wrong.");
  }
  return result;
}

async function loadTasks() {
  return request(API_URL);
}

async function createTask(data) {
  return request(API_URL, { method: "POST", body: JSON.stringify(data) });
}

async function updateTask(id, data) {
  const body = {
    title: data.title,
    description: data.description,
    status: data.status,
  };
  return request(`${API_URL}/${id}`, { method: "PUT", body: JSON.stringify(body) });
}

async function deleteTask(id) {
  return request(`${API_URL}/${id}`, { method: "DELETE" });
}

// ---------- Display ----------
function showMessage(text, isError = false) {
  $("message").textContent = text;
  $("message").classList.toggle("error", isError);
}

function makeButton(text, className, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = text;
  button.className = className;
  button.addEventListener("click", onClick);
  return button;
}

function render() {
  taskList.innerHTML = "";

  tasks.forEach((task) => {
    const done = task.status === "completed";

    const item = document.createElement("li");
    item.className = done ? "task-item completed" : "task-item";

    // textContent stops typed HTML from running on the page
    const title = document.createElement("h3");
    title.textContent = task.title;
    const description = document.createElement("p");
    description.textContent = task.description;

    const actions = document.createElement("div");
    actions.className = "task-actions";
    actions.append(
      makeButton(done ? "Mark Pending" : "Mark Completed", "btn-toggle", () =>
        run(
          () => updateTask(task.id, { ...task, status: done ? "pending" : "completed" }),
          "Status updated."
        )
      ),
      makeButton("Edit", "btn-edit", () => startEdit(task)),
      makeButton("Delete", "btn-delete", () => {
        if (confirm("Delete this task?")) {
          resetForm();
          run(() => deleteTask(task.id), "Task deleted.");
        }
      })
    );

    item.append(title, description, actions);
    taskList.append(item);
  });

  const completed = tasks.filter((task) => task.status === "completed").length;
  $("total-count").textContent = tasks.length;
  $("completed-count").textContent = completed;
  $("pending-count").textContent = tasks.length - completed;
  $("empty-state").hidden = tasks.length > 0;
}

async function refresh() {
  tasks = await loadTasks();
  render();
}

// Runs an action, reloads the list and reports success or failure
async function run(action, successText) {
  try {
    await action();
    await refresh();
    showMessage(successText);
    return true;
  } catch (error) {
    console.error(error);
    showMessage(error.message, true);
    return false;
  }
}

// ---------- Form ----------
function startEdit(task) {
  $("task-id").value = task.id;
  $("title").value = task.title;
  $("description").value = task.description;
  $("status").value = task.status;
  $("form-title").textContent = "Edit Task";
  $("submit-btn").textContent = "Save Changes";
  $("cancel-btn").hidden = false;
  $("title").focus();
}

function resetForm() {
  form.reset();
  $("task-id").value = "";
  $("form-title").textContent = "Add New Task";
  $("submit-btn").textContent = "Add Task";
  $("cancel-btn").hidden = true;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault(); // stops the page reloading

  const id = Number($("task-id").value);
  const data = {
    title: $("title").value.trim(),
    description: $("description").value.trim(),
    status: $("status").value,
  };

  if (!data.title) {
    showMessage("Title is required.", true);
    return;
  }

  $("submit-btn").disabled = true;
  const saved = await run(
    () => (id ? updateTask(id, data) : createTask(data)),
    id ? "Task updated." : "Task added."
  );
    $("submit-btn").disabled = false;
  if (saved) resetForm();
});

$("cancel-btn").addEventListener("click", resetForm);

refresh().catch((error) => showMessage(error.message, true));
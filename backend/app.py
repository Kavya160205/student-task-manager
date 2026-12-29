import os

from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS

import store

load_dotenv()  # reads backend/.env

app = Flask(__name__)

FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5500")
ALLOWED_ORIGINS = [url.strip() for url in FRONTEND_URL.split(",") if url.strip()]
CORS(app, resources={r"/api/*": {"origins": ALLOWED_ORIGINS}})


def read_task():
    """Check the incoming JSON. Returns (task, error)."""
    body = request.get_json(silent=True)
    if not isinstance(body, dict):
        return None, "Send a JSON object."

    title = body.get("title")
    description = body.get("description", "")
    status = body.get("status", "pending")

    if not isinstance(title, str) or not title.strip():
        return None, "Title is required."
    if not isinstance(description, str):
        return None, "Description must be text."
    if len(title.strip()) > 100 or len(description.strip()) > 500:
        return None, "Title or description is too long."
    if status not in ("pending", "completed"):
        return None, "Status must be pending or completed."

    return {
        "title": title.strip(),
        "description": description.strip(),
        "status": status,
    }, None


@app.get("/")
def home():
    return jsonify({"message": "Student Task Manager API is running"})


@app.get("/api/health")
def health():
    return jsonify({"status": "ok"})


@app.get("/api/tasks")
def get_tasks():
    return jsonify(store.get_tasks())


@app.post("/api/tasks")
def create_task():
    data, error = read_task()
    if error:
        return jsonify({"error": error}), 400
    return jsonify(store.create_task(data)), 201


@app.put("/api/tasks/<int:task_id>")
def update_task(task_id):
    data, error = read_task()
    if error:
        return jsonify({"error": error}), 400
    task = store.update_task(task_id, data)
    if task is None:
        return jsonify({"error": "Task not found."}), 404
    return jsonify(task)


@app.delete("/api/tasks/<int:task_id>")
def delete_task(task_id):
    if not store.delete_task(task_id):
        return jsonify({"error": "Task not found."}), 404
    return jsonify({"message": "Task deleted."})


if __name__ == "__main__":
    app.run(port=5000, debug=True)
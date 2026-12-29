import os

from dotenv import load_dotenv
from supabase import create_client

load_dotenv()

supabase = create_client(
    os.environ["SUPABASE_URL"],
    os.environ["SUPABASE_SECRET_KEY"],
)


def get_tasks():
    return supabase.table("tasks").select("*").order("created_at", desc=True).execute().data


def create_task(data):
    return supabase.table("tasks").insert(data).execute().data[0]


def update_task(task_id, data):
    rows = supabase.table("tasks").update(data).eq("id", task_id).execute().data
    return rows[0] if rows else None


def delete_task(task_id):
    rows = supabase.table("tasks").delete().eq("id", task_id).execute().data
    return bool(rows)
# Integration tests: full HTTP requests for /tasks and /projects


def create_task(client, headers, **fields):
    body = {"title": "Test task", **fields}
    response = client.post("/tasks", json=body, headers=headers)
    assert response.status_code == 201, response.text
    return response.json()


# ---------- auth required ----------

def test_tasks_require_login(client):
    assert client.get("/tasks").status_code == 401
    assert client.post("/tasks", json={"title": "x"}).status_code == 401


# ---------- create + validation ----------

def test_create_task_with_defaults(client, auth_headers):
    task = create_task(client, auth_headers, title="Buy milk")
    assert task["title"] == "Buy milk"
    assert task["status"] == "todo"
    assert task["priority"] == "medium"
    assert task["completed_at"] is None


def test_create_task_with_all_fields(client, auth_headers):
    task = create_task(
        client,
        auth_headers,
        title="Finish CA",
        description="Report and video",
        status="in_progress",
        priority="high",
        due_date="2026-12-16",
    )
    assert task["status"] == "in_progress"
    assert task["priority"] == "high"
    assert task["due_date"] == "2026-12-16"


def test_create_task_rejects_blank_title(client, auth_headers):
    response = client.post("/tasks", json={"title": "   "}, headers=auth_headers)
    assert response.status_code == 422


def test_create_task_rejects_invalid_status(client, auth_headers):
    response = client.post("/tasks", json={"title": "x", "status": "finished"}, headers=auth_headers)
    assert response.status_code == 422


def test_create_task_rejects_invalid_date(client, auth_headers):
    response = client.post("/tasks", json={"title": "x", "due_date": "not-a-date"}, headers=auth_headers)
    assert response.status_code == 422


# ---------- read / list / filter ----------

def test_list_and_get_tasks(client, auth_headers):
    first = create_task(client, auth_headers, title="One")
    create_task(client, auth_headers, title="Two")

    listed = client.get("/tasks", headers=auth_headers).json()
    assert len(listed) == 2

    response = client.get(f"/tasks/{first['id']}", headers=auth_headers)
    assert response.status_code == 200
    assert response.json()["title"] == "One"


def test_filter_tasks_by_status(client, auth_headers):
    create_task(client, auth_headers, title="Open")
    create_task(client, auth_headers, title="Closed", status="done")

    response = client.get("/tasks?status=done", headers=auth_headers)
    titles = [t["title"] for t in response.json()]
    assert titles == ["Closed"]


def test_get_missing_task_returns_404(client, auth_headers):
    assert client.get("/tasks/9999", headers=auth_headers).status_code == 404


# ---------- update / delete ----------

def test_patch_task_to_done_sets_completed_at(client, auth_headers):
    task = create_task(client, auth_headers)
    response = client.patch(f"/tasks/{task['id']}", json={"status": "done"}, headers=auth_headers)
    assert response.status_code == 200
    assert response.json()["status"] == "done"
    assert response.json()["completed_at"] is not None


def test_delete_task(client, auth_headers):
    task = create_task(client, auth_headers)
    assert client.delete(f"/tasks/{task['id']}", headers=auth_headers).status_code == 204
    assert client.get(f"/tasks/{task['id']}", headers=auth_headers).status_code == 404


# ---------- multi-user data isolation ----------

def test_users_cannot_see_each_others_tasks(client, auth_headers, other_auth_headers):
    alice_task = create_task(client, auth_headers, title="Alice's secret")

    assert client.get("/tasks", headers=other_auth_headers).json() == []
    assert client.get(f"/tasks/{alice_task['id']}", headers=other_auth_headers).status_code == 404


def test_users_cannot_change_or_delete_each_others_tasks(client, auth_headers, other_auth_headers):
    alice_task = create_task(client, auth_headers)
    url = f"/tasks/{alice_task['id']}"

    assert client.patch(url, json={"title": "hacked"}, headers=other_auth_headers).status_code == 404
    assert client.delete(url, headers=other_auth_headers).status_code == 404
    assert client.get(url, headers=auth_headers).json()["title"] == "Test task"


# ---------- projects ----------

def test_project_crud_and_task_grouping(client, auth_headers):
    project = client.post("/projects", json={"name": "College"}, headers=auth_headers).json()

    task = create_task(client, auth_headers, title="CA", project_id=project["id"])
    assert task["project_id"] == project["id"]

    in_project = client.get(f"/tasks?project_id={project['id']}", headers=auth_headers).json()
    assert [t["title"] for t in in_project] == ["CA"]

    renamed = client.patch(f"/projects/{project['id']}", json={"name": "NCI"}, headers=auth_headers)
    assert renamed.json()["name"] == "NCI"


def test_deleting_project_keeps_its_tasks(client, auth_headers):
    project = client.post("/projects", json={"name": "Temp"}, headers=auth_headers).json()
    task = create_task(client, auth_headers, project_id=project["id"])

    assert client.delete(f"/projects/{project['id']}", headers=auth_headers).status_code == 204
    kept = client.get(f"/tasks/{task['id']}", headers=auth_headers).json()
    assert kept["project_id"] is None


def test_cannot_put_task_in_another_users_project(client, auth_headers, other_auth_headers):
    project = client.post("/projects", json={"name": "Alice only"}, headers=auth_headers).json()
    response = client.post(
        "/tasks", json={"title": "x", "project_id": project["id"]}, headers=other_auth_headers
    )
    assert response.status_code == 404


def test_project_name_is_required(client, auth_headers):
    assert client.post("/projects", json={"name": ""}, headers=auth_headers).status_code == 422
# Integration tests: /analytics/summary through the real API and test database


def test_analytics_requires_login(client):
    assert client.get("/analytics/summary").status_code == 401


def test_analytics_summary_for_new_user_is_empty(client, auth_headers):
    response = client.get("/analytics/summary", headers=auth_headers)
    assert response.status_code == 200
    body = response.json()
    assert body["total_tasks"] == 0
    assert body["completion_rate"] == 0.0
    assert len(body["completed_per_week"]) == 8


def test_analytics_summary_reflects_users_tasks(client, auth_headers):
    project = client.post("/projects", json={"name": "College"}, headers=auth_headers).json()
    tasks = [
        {"title": "Done one", "status": "done", "project_id": project["id"]},
        {"title": "Open one", "project_id": project["id"]},
        {"title": "Late", "due_date": "2020-01-01"},
    ]
    for task in tasks:
        client.post("/tasks", json=task, headers=auth_headers)

    body = client.get("/analytics/summary", headers=auth_headers).json()

    assert body["total_tasks"] == 3
    assert body["completed_tasks"] == 1
    assert body["overdue_tasks"] == 1
    assert body["completed_per_week"][-1]["completed"] == 1  # completed this week

    college = next(p for p in body["projects"] if p["project_name"] == "College")
    assert college["completion_rate"] == 0.5


def test_analytics_only_counts_own_tasks(client, auth_headers, other_auth_headers):
    client.post("/tasks", json={"title": "Alice's"}, headers=auth_headers)
    body = client.get("/analytics/summary", headers=other_auth_headers).json()
    assert body["total_tasks"] == 0


def test_analytics_weeks_parameter_is_validated(client, auth_headers):
    response = client.get("/analytics/summary?weeks=4", headers=auth_headers)
    assert len(response.json()["completed_per_week"]) == 4
    assert client.get("/analytics/summary?weeks=0", headers=auth_headers).status_code == 422

def test_analytics_uses_the_callers_time_zone(client, auth_headers):
    # Completed "now" in UTC. In a far-ahead time zone the local date can already be
    # tomorrow, but the completion must still land in that zone's current week.
    client.post("/tasks", json={"title": "Done", "status": "done"}, headers=auth_headers)
    for tz in ["UTC", "Europe/Dublin", "Pacific/Kiritimati", "Pacific/Pago_Pago"]:
        body = client.get(f"/analytics/summary?tz={tz}", headers=auth_headers).json()
        assert body["completed_per_week"][-1]["completed"] == 1, tz


def test_analytics_rejects_unknown_time_zone(client, auth_headers):
    response = client.get("/analytics/summary?tz=Mars/Olympus_Mons", headers=auth_headers)
    assert response.status_code == 422


def test_analytics_summary_has_due_counts(client, auth_headers):
    body = client.get("/analytics/summary", headers=auth_headers).json()
    assert body["due_today"] == 0
    assert body["due_this_week"] == 0

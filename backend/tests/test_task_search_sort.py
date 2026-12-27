# Integration tests: searching and sorting the task list


def add(client, headers, title, **fields):
    response = client.post("/tasks", json={"title": title, **fields}, headers=headers)
    assert response.status_code == 201, response.text
    return response.json()


def titles(response):
    assert response.status_code == 200, response.text
    return [t["title"] for t in response.json()]


def test_search_matches_title_and_description_case_insensitively(client, auth_headers):
    add(client, auth_headers, "Write REPORT")
    add(client, auth_headers, "Buy milk", description="for the report meeting")
    add(client, auth_headers, "Gym")
    found = titles(client.get("/tasks?q=report", headers=auth_headers))
    assert sorted(found) == ["Buy milk", "Write REPORT"]


def test_search_treats_wildcards_literally(client, auth_headers):
    add(client, auth_headers, "100% done")
    add(client, auth_headers, "Something else")
    assert titles(client.get("/tasks?q=%25", headers=auth_headers)) == ["100% done"]
    assert titles(client.get("/tasks?q=_", headers=auth_headers)) == []


def test_search_only_sees_own_tasks(client, auth_headers, other_auth_headers):
    add(client, auth_headers, "Secret plan")
    assert titles(client.get("/tasks?q=secret", headers=other_auth_headers)) == []


def test_sort_by_due_date_puts_undated_last(client, auth_headers):
    add(client, auth_headers, "No date")
    add(client, auth_headers, "Later", due_date="2027-03-01")
    add(client, auth_headers, "Sooner", due_date="2027-01-01")
    assert titles(client.get("/tasks?sort=due_date", headers=auth_headers)) == ["Sooner", "Later", "No date"]


def test_sort_by_priority_is_high_first(client, auth_headers):
    add(client, auth_headers, "Low", priority="low")
    add(client, auth_headers, "High", priority="high")
    add(client, auth_headers, "Medium", priority="medium")
    assert titles(client.get("/tasks?sort=priority", headers=auth_headers)) == ["High", "Medium", "Low"]


def test_sort_by_title(client, auth_headers):
    add(client, auth_headers, "banana")
    add(client, auth_headers, "Apple")
    add(client, auth_headers, "cherry")
    assert titles(client.get("/tasks?sort=title", headers=auth_headers)) == ["Apple", "banana", "cherry"]


def test_default_sort_is_newest_first(client, auth_headers):
    add(client, auth_headers, "First")
    add(client, auth_headers, "Second")
    assert titles(client.get("/tasks", headers=auth_headers)) == ["Second", "First"]


def test_invalid_sort_returns_422(client, auth_headers):
    assert client.get("/tasks?sort=colour", headers=auth_headers).status_code == 422


def test_search_combines_with_status_filter(client, auth_headers):
    add(client, auth_headers, "Report draft", status="done")
    add(client, auth_headers, "Report final")
    assert titles(client.get("/tasks?q=report&status=done", headers=auth_headers)) == ["Report draft"]

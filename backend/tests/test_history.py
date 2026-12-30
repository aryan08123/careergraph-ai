import pytest

from app import create_app

A = "11111111-1111-4111-8111-111111111111"
B = "22222222-2222-4222-8222-222222222222"

MATCH = {
    "summary": {"score": 67.4, "counts": {"demonstrated": 4, "partial": 1, "not_demonstrated": 2}},
    "matrix": [{"requirement": "Python"}],
    "gaps": [],
}


@pytest.fixture
def client(tmp_path):
    return create_app({"DATABASE_URL": f"sqlite:///{tmp_path.as_posix()}/test.db"}).test_client()


def as_user(user):
    return {"X-Client-Id": user}


def save(client, user=A, **changes):
    body = {"job_title": "Junior Engineer", "company": "Northwind", "match": MATCH, **changes}
    return client.post("/api/history", json=body, headers=as_user(user))


def test_requires_client_id(client):
    assert client.get("/api/history").status_code == 400


def test_rejects_invalid_client_id(client):
    assert client.get("/api/history", headers=as_user("not-a-uuid")).status_code == 400


def test_save_list_and_open(client):
    created = save(client)
    assert created.status_code == 201
    analysis_id = created.get_json()["analysis"]["id"]

    listing = client.get("/api/history", headers=as_user(A)).get_json()["analyses"]
    assert [item["id"] for item in listing] == [analysis_id]
    assert listing[0]["score"] == 67.4 and listing[0]["job_title"] == "Junior Engineer"
    assert listing[0]["has_roadmap"] is False and "match" not in listing[0]

    opened = client.get(f"/api/history/{analysis_id}", headers=as_user(A)).get_json()["analysis"]
    assert opened["match"] == MATCH and opened["roadmap"] is None


def test_other_clients_cannot_see_or_change_it(client):
    analysis_id = save(client).get_json()["analysis"]["id"]
    url = f"/api/history/{analysis_id}"

    assert client.get("/api/history", headers=as_user(B)).get_json()["analyses"] == []
    assert client.get(url, headers=as_user(B)).status_code == 404
    assert client.put(url, json={"roadmap": {"tasks": []}}, headers=as_user(B)).status_code == 404
    assert client.delete(url, headers=as_user(B)).status_code == 404
    assert client.get(url, headers=as_user(A)).status_code == 200


def test_update_adds_roadmap_and_interview(client):
    analysis_id = save(client).get_json()["analysis"]["id"]
    url = f"/api/history/{analysis_id}"

    response = client.put(url, json={"roadmap": {"tasks": [1]}, "interview": {"questions": []}}, headers=as_user(A))
    assert response.status_code == 200
    assert response.get_json()["analysis"]["has_roadmap"] is True

    opened = client.get(url, headers=as_user(A)).get_json()["analysis"]
    assert opened["roadmap"] == {"tasks": [1]} and opened["interview"] == {"questions": []}


def test_update_needs_something_to_save(client):
    analysis_id = save(client).get_json()["analysis"]["id"]
    assert client.put(f"/api/history/{analysis_id}", json={}, headers=as_user(A)).status_code == 400


@pytest.mark.parametrize(
    "match",
    [
        None,
        {},
        {"summary": {"score": "high", "counts": {}}, "matrix": [], "gaps": []},
        {"summary": {"score": 50, "counts": {}}, "matrix": "x", "gaps": []},
        {"summary": {"score": True, "counts": {}}, "matrix": [], "gaps": []},
    ],
)
def test_rejects_malformed_match(client, match):
    assert save(client, match=match).status_code == 400


def test_rejects_malformed_roadmap(client):
    assert save(client, roadmap="oops").status_code == 400


def test_delete_one(client):
    analysis_id = save(client).get_json()["analysis"]["id"]
    assert client.delete(f"/api/history/{analysis_id}", headers=as_user(A)).status_code == 204
    assert client.get("/api/history", headers=as_user(A)).get_json()["analyses"] == []


def test_delete_all_only_removes_own_data(client):
    save(client)
    save(client)
    save(client, user=B)

    response = client.delete("/api/history", headers=as_user(A))
    assert response.get_json() == {"deleted": 2}
    assert client.get("/api/history", headers=as_user(A)).get_json()["analyses"] == []
    assert len(client.get("/api/history", headers=as_user(B)).get_json()["analyses"]) == 1


def test_history_limit(client, monkeypatch):
    monkeypatch.setattr("app.services.history.MAX_PER_CLIENT", 2)
    assert save(client).status_code == 201
    assert save(client).status_code == 201
    assert save(client).status_code == 409


def test_long_text_is_clipped(client):
    analysis_id = save(client, job_title="x" * 500).get_json()["analysis"]["id"]
    opened = client.get(f"/api/history/{analysis_id}", headers=as_user(A)).get_json()["analysis"]
    assert len(opened["job_title"]) == 200


def test_unknown_id_is_404(client):
    assert client.get("/api/history/does-not-exist", headers=as_user(A)).status_code == 404 
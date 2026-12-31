import pytest

from app import create_app


@pytest.fixture
def dist(tmp_path):
    folder = tmp_path / "dist"
    (folder / "assets").mkdir(parents=True)
    (folder / "index.html").write_text("<!doctype html><title>CareerGraph</title>", encoding="utf-8")
    (folder / "assets" / "app.js").write_text("console.log('hi')", encoding="utf-8")
    (tmp_path / "secret.txt").write_text("TOPSECRET", encoding="utf-8")
    return folder


@pytest.fixture
def client(dist, tmp_path):
    app = create_app({"FRONTEND_DIST": str(dist), "DATABASE_URL": f"sqlite:///{tmp_path.as_posix()}/t.db"})
    return app.test_client()


def test_serves_index_at_root(client):
    response = client.get("/")
    assert response.status_code == 200
    assert b"CareerGraph" in response.data
    assert response.headers["Cache-Control"] == "no-cache"


def test_client_side_routes_fall_back_to_index(client):
    response = client.get("/results")
    assert response.status_code == 200
    assert b"CareerGraph" in response.data


def test_assets_are_cached_and_missing_assets_are_404(client):
    asset = client.get("/assets/app.js")
    assert asset.status_code == 200
    assert "max-age=31536000" in asset.headers["Cache-Control"]
    assert client.get("/assets/missing.js").status_code == 404


def test_unknown_api_routes_return_json_404(client):
    response = client.get("/api/nothing")
    assert response.status_code == 404
    assert response.get_json() == {"error": "Not found."}


def test_api_still_works_next_to_the_frontend(client):
    assert client.get("/api/health").get_json()["status"] == "ok"


def test_security_headers_are_set(client):
    response = client.get("/")
    assert response.headers["X-Content-Type-Options"] == "nosniff"
    assert response.headers["X-Frame-Options"] == "DENY"
    assert "default-src 'self'" in response.headers["Content-Security-Policy"]


def test_api_only_mode_without_a_build(tmp_path):
    app = create_app(
        {"FRONTEND_DIST": str(tmp_path / "missing"), "DATABASE_URL": f"sqlite:///{tmp_path.as_posix()}/t.db"}
    )
    assert app.test_client().get("/").status_code == 404


def test_path_traversal_is_blocked(client):
    response = client.get("/..%2Fsecret.txt")
    assert b"TOPSECRET" not in response.data

    
import pytest
from fastapi.testclient import TestClient

from app import main


@pytest.fixture
def client(tmp_path, monkeypatch):
    dist = tmp_path / "dist"
    dist.mkdir()
    (dist / "index.html").write_text("app page")
    (dist / "icon.svg").write_text("icon")
    (tmp_path / "secret.txt").write_text("secret")
    monkeypatch.setattr(main, "DIST", dist)
    return TestClient(main.app)


@pytest.mark.parametrize("path,expected", [
    ("/", "app page"), ("/check/child", "app page"), ("/icon.svg", "icon"),
    ("/%2e%2e/secret.txt", "app page"),
])
def test_pages_and_files(client, path, expected):
    assert client.get(path).text == expected


def test_unknown_api_path_is_not_a_page(client):
    assert client.get("/api/unknown").status_code == 404

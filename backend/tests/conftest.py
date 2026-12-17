import os
import sys
import tempfile

_tmp = tempfile.mkdtemp(prefix="mboaagri_test_")
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp}/test.db"
os.environ["AI_PROVIDER"] = "mock"
os.environ["APP_ENV"] = "development"
os.environ["ADMIN_EMAIL"] = "root@mboaagri-test.com"
os.environ["ADMIN_PASSWORD"] = "RootPass123"
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

import pytest
from fastapi.testclient import TestClient

import auth
from main import app


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as c:
        yield c


@pytest.fixture(autouse=True)
def _reset_throttle():
    auth.reset_throttle()
    yield


def register(client, role, email, name="Test User", region="Centre", **extra):
    body = {"full_name": name, "email": email, "password": "Passw0rd123", "role": role, "region": region, **extra}
    r = client.post("/api/auth/register", json=body)
    assert r.status_code == 201, r.text
    return r.json()["access_token"], r.json()["user"]


def H(token):
    return {"Authorization": f"Bearer {token}"}

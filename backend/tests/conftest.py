import os
from datetime import datetime
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config as AlembicConfig
from sqlalchemy import text

TEST_URL = os.getenv("TEST_DATABASE_URL", "postgresql://app:app@localhost:5432/restaurant_test")
# Las pruebas borran las reservas: nunca deben tocar la base de desarrollo.
assert TEST_URL.rsplit("/", 1)[-1].split("?")[0].endswith("_test")
os.environ["DATABASE_URL"] = TEST_URL

from app import create_app, rules  # noqa: E402
from app.config import Config  # noqa: E402
from app.extensions import limiter  # noqa: E402

SECRET = "test-secret"
NOW = datetime(2027, 1, 4, 10, 0, tzinfo=rules.TZ)  # lunes


@pytest.fixture(scope="session")
def app():
    command.upgrade(AlembicConfig(Path(__file__).parent.parent / "alembic.ini"), "head")
    base = Config.from_env()
    return create_app(
        Config(
            database_url=base.database_url,
            agent_tool_secret=SECRET,
            elevenlabs_api_key="",
            elevenlabs_agent_id="",
            sessions_per_ip="3 per hour",
            sessions_total="20 per day",
        )
    )


@pytest.fixture(autouse=True)
def clean(app, monkeypatch):
    monkeypatch.setattr(rules, "now", lambda: NOW)
    limiter.reset()
    with app.config["SESSION"]() as db:
        db.execute(text("TRUNCATE reservations RESTART IDENTITY"))
        db.commit()


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture
def tool(client):
    def call(name, secret=SECRET, **body):
        return client.post(
            f"/api/agent/tools/{name}", json=body, headers={"X-Agent-Secret": secret}
        )

    return call


@pytest.fixture
def book(tool):
    def call(n=0, **changes):
        body = {
            "date": "2027-01-08",
            "time": "14:00",
            "party_size": 2,
            "customer_name": "Ana López",
            "phone": f"+52 222 000 {n:04d}",
        }
        return tool("create-reservation", **(body | changes)).get_json()

    return call

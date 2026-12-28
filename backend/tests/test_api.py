from types import SimpleNamespace

from app import public_api


def test_tools_need_the_secret(tool):
    assert tool("check-availability", secret="otro").status_code == 401
    assert tool("create-reservation", secret="").status_code == 401


def test_calendar_only_exposes_the_first_name(client, book):
    created = book(1, notes="Alergia a la nuez")
    response = client.get("/api/calendar?date=2027-01-08")
    data = response.get_json()
    assert data["reservations"] == [
        {
            "id": 1,
            "table_id": 1,
            "name": "Ana",
            "party_size": 2,
            "start": "14:00",
            "end": "15:30",
        }
    ]
    assert [d["count"] for d in data["week"]] == [0, 0, 0, 0, 1, 0, 0]
    assert len(data["tables"]) == 10
    text = response.get_data(as_text=True)
    for private in ("López", "222", "Alergia", created["code"]):
        assert private not in text


def test_calendar_rejects_bad_dates(client):
    assert client.get("/api/calendar?date=manana").status_code == 400
    assert client.get("/api/calendar?date=9999-12-31").status_code == 400


def test_session_without_configuration(client):
    assert client.post("/api/agent/session").status_code == 503


def test_session_returns_signed_url_and_is_limited(app, client, monkeypatch):
    conversations = SimpleNamespace(
        get_signed_url=lambda agent_id: SimpleNamespace(signed_url=f"wss://x/{agent_id}")
    )
    fake = SimpleNamespace(conversational_ai=SimpleNamespace(conversations=conversations))
    monkeypatch.setattr(public_api, "ElevenLabs", lambda **_: fake)
    config = app.config["APP"]
    monkeypatch.setitem(
        app.config,
        "APP",
        type(config)(
            **{**config.__dict__, "elevenlabs_api_key": "clave", "elevenlabs_agent_id": "agente"}
        ),
    )
    first = client.post("/api/agent/session")
    assert first.get_json()["signed_url"] == "wss://x/agente"
    assert "clave" not in first.get_data(as_text=True)
    assert [client.post("/api/agent/session").status_code for _ in range(3)] == [200, 200, 429]


def test_unknown_api_path_is_404(client):
    assert client.get("/api/nada").status_code == 404

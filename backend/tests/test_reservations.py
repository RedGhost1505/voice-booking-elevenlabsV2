from concurrent.futures import ThreadPoolExecutor

import pytest


def test_free_slot_is_available(tool):
    data = tool("check-availability", date="2027-01-08", time="14:00", party_size=2).get_json()
    assert data["ok"] is True
    assert data["when"] == "viernes 8 de enero de 2027, 14:00"


@pytest.mark.parametrize(
    ("changes", "reason"),
    [
        ({"time": "07:45"}, "outside_hours"),
        ({"time": "16:45"}, "outside_hours"),
        ({"time": "14:10"}, "invalid_slot"),
        ({"date": "2027-01-04", "time": "09:00"}, "in_the_past"),
        ({"date": "2027-06-01"}, "too_far_ahead"),
        ({"party_size": 7}, "party_too_large"),
    ],
)
def test_rules_reject(book, changes, reason):
    assert book(**changes)["reason"] == reason


@pytest.mark.parametrize("time", ["08:00", "16:30"])
def test_first_and_last_seating(book, time):
    assert book(time=time)["ok"] is True


def test_open_every_day(book):
    assert all(book(n, date=f"2027-01-{11 + n}")["ok"] for n in range(7))


def test_smallest_table_first(book):
    assert book(1, party_size=2)["table"] == "Mesa 1"
    assert book(2, party_size=3)["table"] == "Mesa 5"
    assert book(3, party_size=6)["table"] == "Mesa 9"


def test_full_house_offers_nearest_times(book):
    assert book(1, party_size=6)["ok"] and book(2, party_size=6)["ok"]
    data = book(3, party_size=6)
    assert data["reason"] == "fully_booked"
    assert data["alternatives"] == ["12:15", "12:30", "15:30"]


def test_back_to_back_uses_same_table(book):
    assert book(1, time="12:30")["table"] == "Mesa 1"
    assert book(2, time="14:00")["table"] == "Mesa 1"


def test_retry_does_not_duplicate(book):
    assert book(1)["code"] == book(1)["code"]


def test_simultaneous_requests_never_double_book(app, client):
    """30 personas piden a la vez las 2 mesas de 6: solo 2 la consiguen."""

    def attempt(n):
        return (
            app.test_client()
            .post(
                "/api/agent/tools/create-reservation",
                headers={"X-Agent-Secret": "test-secret"},
                json={
                    "date": "2027-01-08",
                    "time": "14:00",
                    "party_size": 6,
                    "customer_name": "Cliente",
                    "phone": f"+5222200{n:05d}",
                },
            )
            .get_json()
        )

    with ThreadPoolExecutor(10) as pool:
        results = list(pool.map(attempt, range(30)))

    winners = [r for r in results if r["ok"]]
    assert sorted(r["table"] for r in winners) == ["Mesa 10", "Mesa 9"]
    assert {r["reason"] for r in results if not r["ok"]} == {"fully_booked"}
    assert len(client.get("/api/calendar?date=2027-01-08").get_json()["reservations"]) == 2


def test_missing_data_names_the_fields(tool):
    data = tool("create-reservation", date="2027-01-08", time="14:00", party_size=2).get_json()
    assert data["reason"] == "invalid_data"
    assert data["fields"] == ["customer_name", "phone"]

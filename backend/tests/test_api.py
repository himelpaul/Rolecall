import pytest
from sqlalchemy.orm import Session

from database import driver_url, engine
from seed import seed


def notice(**changes):
    return {"title": "Fire drill", "message": "At 3 PM.", "target": "all", **changes}


def titles(client, headers):
    return [item["title"] for item in client.get("/api/notifications", headers=headers).json()]


def unread(client):
    return {user["name"]: user["unread"] for user in client.get("/api/users").json()}


# Who can send, and who receives


def test_everyone_gets_a_broadcast(client, people, as_):
    sent = client.post("/api/notifications", json=notice(), headers=as_("Himel"))
    assert sent.status_code == 201
    assert len(sent.json()["recipients"]) == len(people) == 6
    for name in people:
        assert titles(client, as_(name))[0] == "Fire drill"


def test_only_the_picked_roles_get_it(client, role_ids, as_):
    body = notice(target="roles", role_ids=[role_ids["Manager"], role_ids["Support"]])
    sent = client.post("/api/notifications", json=body, headers=as_("Himel")).json()
    assert {r["user"]["name"] for r in sent["recipients"]} == {"Mahi", "Nayeem", "Dip"}
    assert [role["name"] for role in sent["roles"]] == ["Manager", "Support"]
    assert "Fire drill" in titles(client, as_("Dip"))
    assert "Fire drill" not in titles(client, as_("Arun"))


@pytest.mark.parametrize("name", ["Mahi", "Arun", "Borun", "Dip"])
def test_only_admins_can_send_or_see_receipts(client, as_, name):
    assert client.post("/api/notifications", json=notice(), headers=as_(name)).status_code == 403
    assert client.get("/api/notifications/sent", headers=as_(name)).status_code == 403


def test_unknown_and_missing_callers_are_refused(client):
    assert client.get("/api/notifications", headers={"X-User-Id": "999"}).status_code == 401
    assert client.get("/api/notifications").status_code == 422


@pytest.mark.parametrize(
    "bad",
    [
        {"title": "   "},
        {"message": ""},
        {"title": "x" * 121},
        {"target": "roles", "role_ids": []},
        {"target": "roles", "role_ids": [999]},
        {"target": "nobody"},
    ],
)
def test_bad_notifications_are_rejected_and_not_stored(client, as_, bad):
    before = titles(client, as_("Himel"))
    reply = client.post("/api/notifications", json=notice(**bad), headers=as_("Himel"))
    assert reply.status_code == 422
    assert titles(client, as_("Himel")) == before


# Reading


def test_reading_changes_only_your_own_copy(client, as_):
    sent = client.post("/api/notifications", json=notice(), headers=as_("Himel")).json()
    before = unread(client)
    url = f"/api/notifications/{sent['id']}"

    read = client.patch(url, json={"is_read": True}, headers=as_("Mahi"))
    assert read.json()["read_at"]
    assert unread(client) == {**before, "Mahi": before["Mahi"] - 1}

    # Doing it twice keeps the first time.
    again = client.patch(url, json={"is_read": True}, headers=as_("Mahi"))
    assert again.json()["read_at"] == read.json()["read_at"]

    assert client.patch(url, json={"is_read": False}, headers=as_("Mahi")).json()["read_at"] is None
    assert unread(client) == before


def test_you_cannot_mark_what_you_never_got(client, role_ids, as_):
    body = notice(target="roles", role_ids=[role_ids["Manager"]])
    sent = client.post("/api/notifications", json=body, headers=as_("Himel")).json()
    url = f"/api/notifications/{sent['id']}"
    assert client.patch(url, json={"is_read": True}, headers=as_("Borun")).status_code == 404


def test_read_all(client, as_):
    before = unread(client)
    assert before["Borun"] > 0
    assert client.post("/api/notifications/read-all", headers=as_("Borun")).status_code == 204
    assert unread(client) == {**before, "Borun": 0}


def test_admin_sees_who_has_read_it(client, as_):
    sent = client.post("/api/notifications", json=notice(), headers=as_("Himel")).json()
    client.patch(f"/api/notifications/{sent['id']}", json={"is_read": True}, headers=as_("Dip"))
    latest = client.get("/api/notifications/sent", headers=as_("Himel")).json()[0]
    assert [r["user"]["name"] for r in latest["recipients"] if r["read_at"]] == ["Dip"]


# Live updates


def test_push_reaches_the_audience_and_nobody_else(client, people, role_ids, as_):
    with (
        client.websocket_connect(f"/ws/{people['Mahi']}") as mahi,
        client.websocket_connect(f"/ws/{people['Arun']}") as arun,
    ):
        managers = notice(title="Managers", target="roles", role_ids=[role_ids["Manager"]])
        client.post("/api/notifications", json=managers, headers=as_("Himel"))
        client.post("/api/notifications", json=notice(title="All"), headers=as_("Himel"))
        assert mahi.receive_json()["data"]["title"] == "Managers"
        assert mahi.receive_json()["data"]["title"] == "All"
        assert arun.receive_json()["data"]["title"] == "All"


def test_every_open_tab_gets_it_even_after_one_closes(client, people, as_):
    url = f"/ws/{people['Mahi']}"
    with client.websocket_connect(url) as first:
        with client.websocket_connect(url) as second:
            client.post("/api/notifications", json=notice(title="One"), headers=as_("Himel"))
            assert first.receive_json()["data"]["title"] == "One"
            assert second.receive_json()["data"]["title"] == "One"
        client.post("/api/notifications", json=notice(title="Two"), headers=as_("Himel"))
        assert first.receive_json()["data"]["title"] == "Two"


def test_admin_hears_about_reads(client, people, as_):
    with client.websocket_connect(f"/ws/{people['Himel']}") as himel:
        client.post("/api/notifications/read-all", headers=as_("Borun"))
        assert himel.receive_json() == {"type": "reads"}


def test_unknown_person_gets_no_socket(client):
    with client.websocket_connect("/ws/999") as socket:
        assert socket.receive()["code"] == 1008


# Data


def test_times_carry_an_offset(client, as_):
    item = client.get("/api/notifications", headers=as_("Mahi")).json()[0]
    assert item["created_at"].endswith(("Z", "+00:00"))


def test_seeding_twice_adds_nothing(client, people):
    with Session(engine) as db:
        assert seed(db) is False
    assert len(client.get("/api/users").json()) == len(people)


def test_plain_postgres_urls_get_a_driver():
    for url in ("postgres://u:p@h/db", "postgresql://u:p@h/db"):
        assert driver_url(url) == "postgresql+psycopg2://u:p@h/db"

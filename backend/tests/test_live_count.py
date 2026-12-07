"""운동 중 렙 수 (2026-12-07 추가, API 번호 미정 [제안]).

앱 안에 판정 규칙이 스쿼트만 있어, 다른 운동은 운동 중 카운트를 서버 AI로 센다. 저장하지 않는다 (US-01).
"""

from app.modules.submission import service as submission_service
from app.modules.submission.ai_recount import WorkoutRecount
from app.modules.submission.schemas import RepIn
from tests.character_helpers import new_player
from tests.submission_helpers import submit_body, upload_chunks

CAPTURE = submit_body()["poseCapture"]


def _start(client, headers, code: str = "PUSHUP") -> str:
    res = client.post("/workout-sessions", json={"exerciseCode": code}, headers=headers)
    assert res.status_code == 201, res.json()
    return res.json()["sessionId"]


def _live(client, headers, session_id: str):
    return client.post(f"/workout-sessions/{session_id}/live-count", json={"poseCapture": CAPTURE}, headers=headers)


def test_us01_live_count_without_chunks_is_zero(client):
    _, headers = new_player(client)
    session_id = _start(client, headers)

    res = _live(client, headers, session_id)

    assert res.status_code == 200
    assert res.json() == {"countedReps": 0, "reps": []}


def test_us01_live_count_returns_ai_reps_and_saves_nothing(client, monkeypatch):
    from datetime import UTC, datetime

    seen = {}

    def fake(session, chunks, capture, *, client_rep_count, reps, ai_confidence):
        seen["exercise"] = session.exercise_code
        seen["chunks"] = len(chunks)
        now = datetime.now(UTC)
        events = [RepIn(rep_no=1, ts=now, counted=True), RepIn(rep_no=2, ts=now, counted=False)]
        return WorkoutRecount(1, 0.8, events, True, [None, "SHALLOW_DEPTH"])

    monkeypatch.setattr(submission_service, "recount_workout", fake)
    _, headers = new_player(client)
    session_id = _start(client, headers)
    upload_chunks(client, headers, session_id, count=2)

    res = _live(client, headers, session_id)

    assert res.status_code == 200
    assert res.json() == {
        "countedReps": 1,
        "reps": [
            {"repNo": 1, "counted": True, "reason": None},
            {"repNo": 2, "counted": False, "reason": "SHALLOW_DEPTH"},
        ],
    }
    assert seen == {"exercise": "PUSHUP", "chunks": 2}
    # 저장하지 않으므로 세션은 그대로 ACTIVE이고 제출건이 없다
    session = client.get(f"/workout-sessions/{session_id}", headers=headers).json()
    assert session["status"] == "ACTIVE"
    assert client.get("/me/submissions", headers=headers).json()["items"] == []


def test_us01_live_count_other_users_session_is_403(client):
    _, owner = new_player(client)
    _, other = new_player(client)
    session_id = _start(client, owner)

    assert _live(client, other, session_id).status_code == 403


def test_us01_live_count_discarded_session_is_409(client):
    _, headers = new_player(client)
    session_id = _start(client, headers)
    assert client.delete(f"/workout-sessions/{session_id}", headers=headers).status_code in (200, 204)

    res = _live(client, headers, session_id)

    assert res.status_code == 409
    assert res.json()["code"] == "INVALID_STATE"

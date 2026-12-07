"""제출 뒤 자동 진행 (submission/progress.py, 2026-12-07 테크리더 결정).

API.md '아직 정하지 않은 것': 시스템이 /internal API(031 → 033 → 041)를 언제 부를지 — 전에는 부르는 곳이 없어
실제 앱의 제출건이 SUBMITTED에서 멈췄다. backlog US-02(계산)·US-03(자동 승인)·US-04(한 번만 지급)를 자동으로 잇는다.
SUBMISSION_AUTO_PROGRESS=1일 때만 켜진다 (기존 테스트는 꺼진 상태 그대로).
"""

import uuid

import pytest

from app.modules.reward.models import RewardLedger
from app.modules.submission import progress
from app.modules.submission.models import WorkoutSubmission
from tests.character_helpers import new_player
from tests.submission_helpers import submit, submit_body, upload_chunks


@pytest.fixture
def auto_on(monkeypatch):
    monkeypatch.setenv(progress.AUTO_PROGRESS_ENV, "1")


def _submit(client, *, confidence=0.94, liveness=True, character=True, headers=None):
    """세션 → (무작위 동작 확인) → 청크 → 제출. (submission_id, 헤더)."""
    if headers is None:
        _, headers = new_player(client)
    if character:
        client.post("/characters", json={}, headers=headers)
    started = client.post("/workout-sessions", json={"exerciseCode": "SQUAT"}, headers=headers).json()
    session_id = started["sessionId"]
    if liveness:
        res = client.post(
            f"/workout-sessions/{session_id}/liveness",
            json={"challengeId": started["liveness"]["challengeId"], "detectedAction": started["liveness"]["action"],
                  "score": 0.95, "detectedAt": "2026-11-10T05:01:12Z"},
            headers=headers,
        )
        assert res.status_code == 200, res.json()
    upload_chunks(client, headers, session_id)
    res = submit(client, headers, session_id, {**submit_body(counted=30), "aiConfidence": confidence})
    assert res.status_code == 202, res.json()
    assert res.json()["status"] == "SUBMITTED"  # 응답은 접수 직후 상태 (API-026 그대로)
    return res.json()["submissionId"], headers


def _status(client, submission_id, headers):
    res = client.get(f"/submissions/{submission_id}", headers=headers)
    assert res.status_code == 200, res.json()
    return res.json()["status"]


def test_us04_auto_progress_submit_goes_to_rewarded_once(client, db, auto_on):
    """(정상) 제출하면 서버가 계산 → 자동 승인 → 지급까지 이어서 한다. 경험치·아이템은 한 번만."""
    submission_id, headers = _submit(client)

    saved = db.get(WorkoutSubmission, uuid.UUID(submission_id))
    db.refresh(saved)
    assert saved.status == "REWARDED"
    assert saved.approval_path == "AI_AUTO"
    assert saved.version == 3  # 제출 0 → 스냅샷 1 → 승인 2 → 지급 3
    assert saved.ai_story  # L3 서사(모의 응답 또는 기본 문구)
    me = client.get("/characters/me", headers=headers).json()
    assert me["exp"] == {"confirmed": 0, "pending": 150}
    assert me["lockedItemCount"] == 1


def test_us04_auto_progress_twice_rewards_once(client, db, auto_on):
    """(실패·거절) 자동 진행이 여러 번 불려도(제출 직후·조회 때) 지급은 한 번만."""
    submission_id, headers = _submit(client)

    assert progress.advance(uuid.UUID(submission_id)) == "REWARDED"
    assert _status(client, submission_id, headers) == "REWARDED"
    assert db.query(RewardLedger).filter_by(submission_id=uuid.UUID(submission_id)).count() == 1
    assert client.get("/characters/me", headers=headers).json()["exp"]["pending"] == 150


def test_us03_auto_progress_low_confidence_stays_prepared(client, db, auto_on):
    """(실패·거절) 확신도가 기준 미만이면 계산까지만 하고 PREPARED에 머문다 (지급 없음)."""
    submission_id, headers = _submit(client, confidence=0.7)

    assert _status(client, submission_id, headers) == "PREPARED"
    assert db.get(RewardLedger, uuid.UUID(submission_id)) is None


def test_us03_auto_progress_without_liveness_is_not_approved(client, db, auto_on):
    """(실패·거절) 무작위 동작 확인을 통과하지 못한 세션은 확신도와 관계없이 자동 승인되지 않는다."""
    submission_id, headers = _submit(client, confidence=0.99, liveness=False)

    assert _status(client, submission_id, headers) == "PREPARED"


def test_us04_auto_progress_resumes_on_read_after_failure(client, db, auto_on):
    """(실패·거절) 지급이 실패하면(캐릭터 없음) APPROVED에 남고, 원인이 풀린 뒤 조회하면 이어서 지급된다."""
    submission_id, headers = _submit(client, character=False)
    saved = db.get(WorkoutSubmission, uuid.UUID(submission_id))
    db.refresh(saved)
    assert saved.status == "APPROVED"

    assert client.post("/characters", json={}, headers=headers).status_code == 201
    client.get(f"/submissions/{submission_id}", headers=headers)  # 조회 응답 뒤 다시 진행
    assert _status(client, submission_id, headers) == "REWARDED"


def test_us06_auto_progress_does_not_touch_canceled(client, db, monkeypatch):
    """(실패·거절) 취소된 건은 자동 진행이 다시 불려도 CANCELED 그대로, 지급 0건."""
    submission_id, headers = _submit(client)  # 자동 진행 꺼진 상태로 제출 → SUBMITTED
    res = client.post(f"/submissions/{submission_id}/cancel", headers=headers | {"If-Match": "0"})
    assert res.status_code == 200, res.json()

    monkeypatch.setenv(progress.AUTO_PROGRESS_ENV, "1")
    assert progress.advance(uuid.UUID(submission_id)) == "CANCELED"
    assert _status(client, submission_id, headers) == "CANCELED"
    assert db.get(RewardLedger, uuid.UUID(submission_id)) is None


def test_auto_progress_is_off_by_default(client, monkeypatch):
    """환경 변수가 없으면 예전처럼 SUBMITTED에 남는다 (기존 테스트·내부 API 흐름 그대로)."""
    monkeypatch.delenv(progress.AUTO_PROGRESS_ENV, raising=False)
    submission_id, headers = _submit(client)

    assert _status(client, submission_id, headers) == "SUBMITTED"

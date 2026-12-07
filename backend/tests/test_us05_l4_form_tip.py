"""L4 교정 코멘트를 자동 진행에서 만든다 (2026-12-07 추가, backlog US-05 '다음에 고칠 점').

입력은 저장된 관절 좌표에서 계산한 무릎 각도 요약 통계만 (llm/pose_summary.py). 좌표 원본은 보내지 않는다.
전에는 자동 진행이 L4를 부르지 않아 결과 화면이 늘 기본 문구였다.
"""

import uuid

import pytest

from app.modules.llm import rules as llm_rules
from app.modules.llm.pose_summary import knee_angle, summarize_frames
from app.modules.submission import progress
from app.modules.submission.models import WorkoutSubmission
from tests.character_helpers import new_player
from tests.submission_helpers import submit, submit_body


def _kp(knee_x: float) -> list:
    """얼굴 0~4번은 null. 엉덩이(0.5,0.4)–무릎(knee_x,0.6)–발목(0.5,0.8): knee_x가 0.5면 일자(180도)."""
    kp = [None] * 5 + [[0.5, 0.3, 0.9]] * 12
    for hip, knee, ankle in ((11, 13, 15), (12, 14, 16)):
        kp[hip] = [0.5, 0.4, 0.9]
        kp[knee] = [knee_x, 0.6, 0.9]
        kp[ankle] = [0.5, 0.8, 0.9]
    return kp


def test_us05_knee_angle_straight_leg_is_180_and_hidden_leg_is_skipped():
    assert knee_angle(_kp(0.5)) == pytest.approx(180.0)
    hidden = _kp(0.5)
    for i in (11, 12):
        hidden[i] = [0.5, 0.4, 0.1]  # 가시도 낮음
    assert knee_angle(hidden) is None


def test_us05_summary_has_only_knee_angle_stats():
    summary = summarize_frames([{"t": 0, "kp": _kp(0.5)}, {"t": 1, "kp": _kp(0.7)}, {"t": 2, "kp": [None] * 17}])

    assert set(summary) == {"kneeAngle"}
    assert set(summary["kneeAngle"]) == {"avg", "min", "max"}
    assert summary["kneeAngle"]["max"] == pytest.approx(180.0)
    assert summary["kneeAngle"]["min"] < 180.0


def test_us05_summary_empty_when_no_measurable_frame():
    assert summarize_frames([{"t": 0, "kp": [None] * 17}]) == {}


def test_us05_auto_progress_saves_l4_form_tip(client, db, monkeypatch):
    monkeypatch.setenv(progress.AUTO_PROGRESS_ENV, "1")
    monkeypatch.setenv("LLM_PROVIDER", "mock")
    _, headers = new_player(client)
    client.post("/characters", json={}, headers=headers)
    started = client.post("/workout-sessions", json={"exerciseCode": "SQUAT"}, headers=headers).json()
    session_id = started["sessionId"]
    client.post(
        f"/workout-sessions/{session_id}/liveness",
        json={"challengeId": started["liveness"]["challengeId"], "detectedAction": started["liveness"]["action"],
              "score": 0.95, "detectedAt": "2026-11-10T05:01:12Z"},
        headers=headers,
    )
    res = client.put(
        f"/workout-sessions/{session_id}/pose-chunks/1",
        json={"seq": 1, "frames": [{"t": 1_000, "kp": _kp(0.5)}, {"t": 2_000, "kp": _kp(0.7)}]},
        headers=headers,
    )
    assert res.status_code == 200, res.json()
    res = submit(client, headers, session_id, {**submit_body(counted=30), "aiConfidence": 0.94})
    assert res.status_code == 202, res.json()

    saved = db.get(WorkoutSubmission, uuid.UUID(res.json()["submissionId"]))
    db.refresh(saved)
    assert saved.ai_form_tip
    assert saved.ai_form_tip != llm_rules.FALLBACK_FORM_TIP
    result = client.get(f"/submissions/{saved.id}/result", headers=headers).json()
    assert result["formComment"]["isFallback"] is False

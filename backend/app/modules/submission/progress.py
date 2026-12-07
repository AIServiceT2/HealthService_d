"""제출 뒤 자동 진행: 보상 계산 → L3 서사 → 자동 승인 → 지급 (2026-12-07, 테크리더 결정).

API.md '아직 정하지 않은 것'의 "시스템이 /internal API(031 → 033 → 041, 049~051)를 언제 어떤 순서로 부를지".
전에는 부르는 곳이 없어 실제 앱의 제출건이 SUBMITTED에서 멈췄다 (테스트는 내부 API를 직접 불렀음).

- 언제: 제출(API-026) 응답 직후 백그라운드로 한 번. 서버가 중간에 재시작돼 멈춘 건은
  제출 상태 조회(API-028) 때 다시 진행한다 (앱이 3초마다 조회함).
- 각 단계는 이미 '한 번만' 되게 만들어져 있어 두 번 불려도 안전하다:
  스냅샷은 있으면 그대로, 자동 승인은 PREPARED일 때만, 지급은 같은 Idempotency-Key면 첫 결과.
  지급 키는 제출건 id로 정해지는 값(uuid5)이라 몇 번 불려도 같다.
- 어떤 단계가 실패하면 거기서 멈추고 상태는 그대로 둔다 (US-02 #3, US-04 #4). 다음 조회 때 다시 시도한다.
- L3 서사·L4 교정 코멘트는 실패해도 진행을 막지 않는다 (03 R5).
  L4 입력은 저장된 관절 좌표에서 계산한 무릎 각도 요약(llm/pose_summary.py)이다 (2026-12-07 추가, 입력 계약은 가안·테크리더 확인 필요).
  전에는 L4를 부르지 않아 결과 화면이 늘 기본 문구였다. 잴 수 있는 각도가 없으면 부르지 않는다.
- 확신도가 기준 미만이면 자동 승인되지 않고 PREPARED에 남는다 (US-03).
- 켜기: 환경 변수 SUBMISSION_AUTO_PROGRESS=1. 기본은 꺼짐 — 기존 테스트가 제출 직후 SUBMITTED를 확인하고
  내부 API를 직접 부르기 때문이다 (테스트 기대값을 바꾸지 않음).
"""

from __future__ import annotations

import logging
import os
import uuid

from app.core.db import SessionLocal
from app.modules.llm import service as llm_service
from app.modules.llm.client import get_llm_client
from app.modules.llm.pose_summary import pose_summary_for_session
from app.modules.review import service as review_service
from app.modules.reward import service as reward_service
from app.modules.snapshot import service as snapshot_service
from app.modules.submission.constants import SubmissionStatus
from app.modules.submission.models import WorkoutSubmission

log = logging.getLogger(__name__)

AUTO_PROGRESS_ENV = "SUBMISSION_AUTO_PROGRESS"
# 자동 진행으로 다음 단계가 남아 있을 수 있는 상태
IN_PROGRESS = (SubmissionStatus.SUBMITTED, SubmissionStatus.PREPARED, SubmissionStatus.APPROVED)
_GRANT_NAMESPACE = uuid.UUID("6f1c7d2e-4b8a-4f3e-9a51-2c0d8e7b4a10")


def enabled() -> bool:
    return os.environ.get(AUTO_PROGRESS_ENV, "").strip().lower() in ("1", "true", "yes", "on")


def grant_key(submission_id: uuid.UUID) -> uuid.UUID:
    """자동 지급의 Idempotency-Key. 같은 제출건이면 늘 같은 값."""
    return uuid.uuid5(_GRANT_NAMESPACE, f"auto-grant:{submission_id}")


def advance(submission_id: uuid.UUID) -> str | None:
    """갈 수 있는 데까지 진행하고 마지막 상태를 돌려준다 (없는 건이면 None). 예외를 밖으로 던지지 않는다."""
    db = SessionLocal()
    try:
        status = _status(db, submission_id)
        if status == SubmissionStatus.SUBMITTED:
            try:
                snapshot_service.prepare_snapshot(db, submission_id)
            except Exception:
                log.exception("auto-progress: 보상 계산 실패 %s", submission_id)
                return _status(db, submission_id)
            try:
                llm_service.generate_narrative(db, get_llm_client(), submission_id)
            except Exception:
                db.rollback()
                log.warning("auto-progress: L3 서사 실패, 기본 문구로 진행 %s", submission_id, exc_info=True)
            _form_tip(db, submission_id)
            status = _status(db, submission_id)
        if status == SubmissionStatus.PREPARED:
            try:
                review_service.auto_approve(db, submission_id)
            except Exception:
                log.exception("auto-progress: 자동 승인 실패 %s", submission_id)
                return _status(db, submission_id)
            status = _status(db, submission_id)
        if status == SubmissionStatus.APPROVED:
            try:
                reward_service.grant(db, submission_id, grant_key(submission_id))
            except Exception:
                log.exception("auto-progress: 지급 실패 %s", submission_id)
            status = _status(db, submission_id)
        return status
    except Exception:
        log.exception("auto-progress: 진행 실패 %s", submission_id)
        return None
    finally:
        db.close()


def _form_tip(db, submission_id: uuid.UUID) -> None:
    """L4 교정 코멘트. 무릎 각도를 잴 수 없거나 실패하면 결과 화면이 기본 문구를 보여 준다."""
    try:
        submission = db.get(WorkoutSubmission, submission_id)
        summary = pose_summary_for_session(db, submission.session_id) if submission is not None else {}
        if summary:
            llm_service.generate_form_tip(db, get_llm_client(), submission_id, summary)
    except Exception:
        db.rollback()
        log.warning("auto-progress: L4 교정 코멘트 실패, 기본 문구로 진행 %s", submission_id, exc_info=True)


def _status(db, submission_id: uuid.UUID) -> str | None:
    db.rollback()  # 다른 트랜잭션이 바꾼 최신 상태를 읽는다
    submission = db.get(WorkoutSubmission, submission_id, populate_existing=True)
    return submission.status if submission is not None else None

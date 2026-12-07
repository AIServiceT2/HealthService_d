"""운동 제출건 상태값과 계산 상수.

상태 이름은 docs/domain/03-rules-states-llm.md 3-2, docs/DATA-MODEL.md '상태값'과 같다.
"""

from enum import StrEnum

from app.modules.workout_session.catalog import EXERCISES


class SubmissionStatus(StrEnum):
    SUBMITTED = "SUBMITTED"
    PREPARED = "PREPARED"
    PENDING_REVIEW = "PENDING_REVIEW"
    APPROVED = "APPROVED"
    REWARDED = "REWARDED"
    REJECTED = "REJECTED"
    CLOSED = "CLOSED"
    CANCELED = "CANCELED"
    REVOKED = "REVOKED"  # MVP에서 쓰지 않음 (F-07 제외, PRD v1.0 6절)


# 운동 종류 값 표기는 미정 (DATA-MODEL.md '아직 정하지 못한 것') — 팀 확인 필요
EXERCISE_SQUAT = "SQUAT"

# 타격 단위: 스쿼트 1회 = 1타 (user-flows.md 4단계, 03 R9).
# 2026-12-07: 다른 운동도 1회(번갈아 하는 운동은 양쪽 1번씩 = 1렙, ai D-83) = 1타로 둔다 [가정·팀 확인 필요]
HIT_UNIT = {code: 1 for code in EXERCISES}

# '같은 시간대 활성 제출건'(노션 API-026 DUPLICATE_SUBMISSION, 03 R3)에서 '활성'으로 보는 상태 [가정·팀 확인 필요].
# 취소·반려·종료·회수된 건은 겹쳐도 새 제출을 막지 않는다
BLOCKING_STATUSES = (
    SubmissionStatus.SUBMITTED,
    SubmissionStatus.PREPARED,
    SubmissionStatus.PENDING_REVIEW,
    SubmissionStatus.APPROVED,
    SubmissionStatus.REWARDED,
)

# 승인 전 취소가 가능한 상태 (노션 API-030, backlog US-06)
CANCELABLE_STATUSES = (
    SubmissionStatus.SUBMITTED,
    SubmissionStatus.PREPARED,
    SubmissionStatus.PENDING_REVIEW,
)

# 한 번에 받는 렙 기록(reps) 최대 개수 [제안·팀 확인 필요]. 일일 상한(스쿼트 200회)보다 넉넉하게 둔다
MAX_REPS_PER_SUBMISSION = 500

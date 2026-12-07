"""L4 입력의 관절 각도 요약 통계를 저장된 관절 좌표(pose_chunk)에서 만든다 (2026-12-07 추가).

L4에는 관절 좌표 원본을 보내지 않고 각도 요약 통계만 보낸다 (03 3-4, STACK.md 'L4 입력').
여기서는 무릎 내각(엉덩이–무릎–발목)만 계산한다. 앱 squatCounter.ts rawKneeAngle과 같은 식이지만,
서버는 영상 크기를 모르므로 0~1 비율 좌표 그대로 잰다 (가로세로 비율만큼 차이가 날 수 있음) [가안].

좌표 배열은 MoveNet 17점 (앱 src/game/rules.ts). 다리: 왼쪽 11·13·15, 오른쪽 12·14·16.
"""

import math
import uuid
from collections.abc import Iterable, Sequence

from sqlalchemy.orm import Session

from app.modules.workout_session import service as session_service

LEGS: tuple[tuple[int, int, int], ...] = ((11, 13, 15), (12, 14, 16))
MIN_VISIBILITY = 0.5  # 앱 SQUAT_CFG.minVisibility와 같은 값


def _angle(a: Sequence[float], b: Sequence[float], c: Sequence[float]) -> float | None:
    v1 = (a[0] - b[0], a[1] - b[1])
    v2 = (c[0] - b[0], c[1] - b[1])
    n1, n2 = math.hypot(*v1), math.hypot(*v2)
    if n1 == 0 or n2 == 0:
        return None
    cos = max(-1.0, min(1.0, (v1[0] * v2[0] + v1[1] * v2[1]) / (n1 * n2)))
    return math.degrees(math.acos(cos))


def knee_angle(kp: Sequence[Sequence[float] | None]) -> float | None:
    """보이는 다리의 무릎 내각 평균(도). 보이는 다리가 없으면 None."""
    angles: list[float] = []
    for hi, ki, ai in LEGS:
        if max(hi, ki, ai) >= len(kp):
            continue
        h, k, a = kp[hi], kp[ki], kp[ai]
        if h is None or k is None or a is None:
            continue
        if min(h[2], k[2], a[2]) < MIN_VISIBILITY:
            continue
        angle = _angle(h, k, a)
        if angle is not None:
            angles.append(angle)
    return sum(angles) / len(angles) if angles else None


def summarize_frames(frames: Iterable[dict]) -> dict[str, dict[str, float]]:
    """프레임들의 무릎 각도 평균·최소·최대. 잴 수 있는 프레임이 없으면 빈 dict."""
    values = [v for v in (knee_angle(f.get("kp") or []) for f in frames) if v is not None]
    if not values:
        return {}
    return {
        "kneeAngle": {
            "avg": round(sum(values) / len(values), 1),
            "min": round(min(values), 1),
            "max": round(max(values), 1),
        }
    }


def pose_summary_for_session(db: Session, session_id: uuid.UUID) -> dict[str, dict[str, float]]:
    frames = (frame for chunk in session_service.get_pose_chunks(db, session_id) for frame in chunk.frames)
    return summarize_frames(frames)

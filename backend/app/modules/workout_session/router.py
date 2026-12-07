"""session API. 노션 '전운시 API 명세서' API-018~027, API-071(음성 안내 멘트).

API-026(제출)은 submission 모듈에 있다 (submission/router.py stub_router).
로그인 확인은 auth 모듈의 get_current_user (Bearer access token).
"""

import uuid

from fastapi import APIRouter, Depends, Path, Query, Request, Response
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.errors import AppError

from app.modules.auth.dependencies import get_current_user
from app.modules.auth.models import User
from app.modules.submission.service import submission_for_session
from app.modules.workout_session import service, voice_cues
from app.modules.workout_session.catalog import (
    CATALOG_VERSION,
    CHUNK_MAX_BYTES,
    CHUNK_MAX_FRAMES,
    EXERCISES,
)
from app.modules.workout_session.voice_cues import VOICE_CUE_VERSION
from app.modules.workout_session.schemas import (
    ChunkSpecOut,
    ErrorResponse,
    DailyCapItem,
    DailyCapsResponse,
    ExerciseCriteria,
    ExerciseItem,
    ExercisesResponse,
    LivenessChallengeOut,
    LivenessRequest,
    LivenessResponse,
    PauseRequest,
    PoseChunkRequest,
    PoseChunkResponse,
    ResumeResponse,
    SessionDetailResponse,
    SessionStatusResponse,
    StartSessionRequest,
    StartSessionResponse,
    VoiceCueOut,
    VoiceCuesResponse,
    VoiceOut,
)

# 입력 오류는 전역 처리기가 422가 아니라 400 VALIDATION_FAILED로 돌려준다 (API-021 LIVENESS_FAILED만 422).
# FastAPI는 라우트에 4XX 응답이 없으면 Swagger에 422 검증 오류를 자동으로 넣으므로 공통 에러 본문을 4XX로 선언한다
router = APIRouter(
    tags=["session"],
    responses={"4XX": {"model": ErrorResponse, "description": "공통 에러 본문 { code, message, details }"}},
)


async def _body_bytes(request: Request) -> int:
    """요청 본문의 실제 바이트 수 (청크 크기 제한 검사용, 노션 API-022)."""
    return len(await request.body())


@router.get(
    "/exercises",
    summary="[API-018] 운동 목록·판정 기준·튜토리얼",
    description="권한: PLAYER. AI 엔진이 판정할 수 있는 15종 (2026-12-07, 스쿼트 외 일일 상한은 가정). 가동범위 수치·권장 촬영 각도·튜토리얼은 미정이라 null",
    response_model=ExercisesResponse,
)
def api_018(_: User = Depends(get_current_user)) -> ExercisesResponse:
    return ExercisesResponse(
        catalog_version=CATALOG_VERSION,
        items=[
            ExerciseItem(
                code=e.code, name=e.name, daily_cap=e.daily_cap, criteria=ExerciseCriteria()
            )
            for e in EXERCISES.values()
        ],
    )


@router.get(
    "/me/daily-caps",
    summary="[API-019] 내 일일 상한 조회",
    description=(
        "권한: PLAYER. date는 KST. reserved는 그날 해제되지 않은 상한 예약 합계(API-026에서 생김)"
    ),
    response_model=DailyCapsResponse,
)
def api_019(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DailyCapsResponse:
    day = service.today_kst()
    return DailyCapsResponse(
        date=day,
        items=[
            DailyCapItem(
                exercise_code=c.exercise.code,
                cap=c.exercise.daily_cap,
                reserved=c.reserved,
                remaining=c.remaining,
            )
            for c in service.daily_caps(db, user.id, day)
        ],
    )


@router.post(
    "/workout-sessions",
    summary="[API-020] 운동 세션 시작",
    description=(
        "권한: PLAYER. 무작위 동작 지시(liveness)를 함께 내려준다. "
        "없는 운동 코드는 400 VALIDATION_FAILED. 일일 상한이 다 차도 막지 않음(차단 여부 미정)"
    ),
    status_code=201,
    response_model=StartSessionResponse,
)
def api_020(
    req: StartSessionRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> StartSessionResponse:
    goal = service.Goal(req.goal.reps, req.goal.sets) if req.goal else None
    target = service.Target(req.target.type, req.target.id) if req.target else None
    session, cap = service.start_session(db, user.id, req.exercise_code, goal, target)
    return StartSessionResponse(
        session_id=session.id,
        status=session.status,
        catalog_version=CATALOG_VERSION,
        remaining_daily_cap=cap.remaining,
        liveness=LivenessChallengeOut(
            challenge_id=session.liveness_challenge_id,
            action=session.liveness_action,
            timeout_sec=service.LIVENESS_TIMEOUT_SECONDS,
        ),
        chunk_spec=ChunkSpecOut(max_frames=CHUNK_MAX_FRAMES, max_bytes=CHUNK_MAX_BYTES),
    )


@router.post(
    "/workout-sessions/{id}/liveness",
    summary="[API-021] 무작위 동작 확인 결과 전송",
    description=(
        "권한: OWNER. 발급한 동작과 같고 제한 시간(서버 시각 기준) 안이면 통과. "
        "실패는 422 LIVENESS_FAILED, 이미 확인했거나 진행 중이 아니면 409 INVALID_STATE. "
        "재시도는 허용하지 않음(실패 정책 미정)"
    ),
    response_model=LivenessResponse,
)
def api_021(
    id: uuid.UUID,
    req: LivenessRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LivenessResponse:
    passed = service.submit_liveness(db, user.id, id, req.challenge_id, req.detected_action)
    if not passed:
        raise AppError(
            422, "LIVENESS_FAILED", "지시한 동작을 확인하지 못했습니다.", {"retryAllowed": False}
        )
    return LivenessResponse(passed=True, retry_allowed=False)


@router.put(
    "/workout-sessions/{id}/pose-chunks/{seq}",
    summary="[API-022] 관절 좌표 청크 업로드",
    description=(
        "권한: OWNER. kp는 [x, y, visibility] 배열이고 얼굴 랜드마크 자리는 null. "
        "관절 33개(MediaPipe)면 0~10번, 17개(MoveNet)면 0~4번이 얼굴. "
        "청크 300프레임·256KB 초과, 얼굴 좌표 포함, 경로와 본문 seq가 다르면 400 VALIDATION_FAILED. "
        "같은 seq는 덮어씀. 종료된 세션이면 409 INVALID_STATE"
    ),
    response_model=PoseChunkResponse,
)
def api_022(
    req: PoseChunkRequest,
    id: uuid.UUID,
    seq: int = Path(ge=1),
    body_bytes: int = Depends(_body_bytes),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PoseChunkResponse:
    if req.seq != seq:
        raise AppError(
            400, "VALIDATION_FAILED", "입력값이 올바르지 않습니다.", {"reason": "SEQ_MISMATCH"}
        )
    frames = [f.model_dump() for f in req.frames]
    received = service.upload_chunk(db, user.id, id, seq, frames, body_bytes)
    return PoseChunkResponse(received=received)


@router.post(
    "/workout-sessions/{id}/pause",
    summary="[API-023] 세션 일시중지",
    description="권한: OWNER. ACTIVE → PAUSED. 진행 중이 아니면 409 INVALID_STATE",
    response_model=SessionStatusResponse,
)
def api_023(
    id: uuid.UUID,
    req: PauseRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SessionStatusResponse:
    session = service.pause_session(db, user.id, id)
    return SessionStatusResponse(session_id=session.id, status=session.status)


@router.post(
    "/workout-sessions/{id}/resume",
    summary="[API-024] 세션 재개",
    description=(
        "권한: OWNER. PAUSED → ACTIVE, 받은 청크 seq 목록을 돌려준다. "
        "일시중지 상태가 아니면 409 INVALID_STATE. 재개 허용 시간은 미정이라 제한 없음"
    ),
    response_model=ResumeResponse,
)
def api_024(
    id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResumeResponse:
    session = service.resume_session(db, user.id, id)
    return ResumeResponse(
        session_id=session.id,
        status=session.status,
        received_chunks=service.received_seqs(db, session.id),
    )


@router.get(
    "/workout-sessions/{id}",
    summary="[API-025] 세션 상태 조회",
    description=(
        "권한: OWNER. 응답을 잃었을 때 기존 접수 여부를 먼저 확인하는 데 쓴다. "
        "남의 세션은 403 FORBIDDEN, 없으면 404 NOT_FOUND. "
        "submissionId는 제출(API-026) 전이면 null"
    ),
    response_model=SessionDetailResponse,
)
def api_025(
    id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SessionDetailResponse:
    session = service.get_owned_session(db, user.id, id)
    return SessionDetailResponse(
        session_id=session.id,
        status=session.status,
        exercise_code=session.exercise_code,
        liveness_passed=session.liveness_passed,
        received_chunks=service.received_seqs(db, session.id),
        submission_id=submission_for_session(db, session.id),
    )


@router.delete(
    "/workout-sessions/{id}",
    summary="[API-027] 세션 폐기",
    description=(
        "권한: OWNER. 세션을 DISCARDED로 바꾸고 받은 좌표 청크를 지운다. "
        "이미 제출된 세션은 409 INVALID_STATE. 이미 폐기된 세션은 다시 보내도 204"
    ),
    status_code=204,
)
def api_027(
    id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    service.discard_session(db, user.id, id)
    return Response(status_code=204)


@router.get(
    "/voice-cues",
    summary="[API-071] 음성 안내 멘트 목록",
    description=(
        "권한: PLAYER. 운동 시작 전에 불러 녹음 파일을 미리 받아 둔다 (운동 중에는 서버를 부르지 않음). "
        "exerciseCode가 없으면 공통 멘트만, 있으면 공통 + 그 운동 멘트. "
        "voiceId(voice1~voice5, 없으면 voice1)의 녹음 주소를 audioUrl에 넣는다. "
        "backend/static/voice/<voiceId>/<code>.m4a(.mp3)가 있으면 /static/voice/ 주소, 녹음 전이면 null. "
        "고른 목소리는 폰에만 저장한다. "
        "카운트 최대 횟수(30)·멘트 문구는 [가안] (노션 JN-039 미정)"
    ),
    response_model=VoiceCuesResponse,
)
def api_071(
    request: Request,
    exercise_code: str | None = Query(default=None, alias="exerciseCode"),
    voice_id: str = Query(default=voice_cues.DEFAULT_VOICE_ID, alias="voiceId"),
    _: User = Depends(get_current_user),
) -> VoiceCuesResponse:
    if exercise_code is not None and exercise_code not in EXERCISES:
        raise AppError(400, "VALIDATION_FAILED", "모르는 운동 종류입니다.", {"reason": "UNKNOWN_EXERCISE"})
    if voice_id not in voice_cues.VOICES_BY_ID:
        raise AppError(400, "VALIDATION_FAILED", "모르는 목소리입니다.", {"reason": "UNKNOWN_VOICE"})
    return VoiceCuesResponse(
        version=VOICE_CUE_VERSION,
        voice_id=voice_id,
        voices=[VoiceOut(id=v.id, name=v.name) for v in voice_cues.VOICES],
        cues=[
            VoiceCueOut(
                code=c.code,
                type=c.type,
                exercise_code=c.exercise_code,
                number=c.number,
                reason_code=c.reason_code,
                text=c.text,
                audio_url=_audio_url(request, voice_id, c.code),
            )
            for c in voice_cues.cues_for(exercise_code)
        ],
    )


def _audio_url(request: Request, voice_id: str, code: str) -> str | None:
    """backend/static/voice/<voice_id>/에 녹음 파일이 있으면 그 주소, 없으면 None (녹음 전)."""
    path = voice_cues.audio_path_for(voice_id, code)
    if path is None:
        return None
    return str(request.url_for("static", path=f"voice/{path}"))

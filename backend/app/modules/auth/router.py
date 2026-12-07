"""auth API. 노션 '전운시 API 명세서' API-001~005.

로그인 방식은 PRD에서 미정이라 노션 명세의 가안(EMAIL, access 30분·refresh 14일)대로 만든다.
"""

from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.modules.auth import service
from app.modules.auth.dependencies import get_current_user
from app.modules.auth.models import User
from app.modules.auth.schemas import (
    DeleteAccountRequest,
    EmailCheckRequest,
    EmailCheckResponse,
    LoginRequest,
    LoginResponse,
    LoginUser,
    MeResponse,
    RefreshRequest,
    SignupRequest,
    SignupResponse,
    TokenResponse,
)
from app.modules.character import service as character_service
from app.modules.guild import service as guild_service
from app.modules.guild_chat import service as guild_chat_service

router = APIRouter(tags=["auth"])


@router.post(
    "/auth/signup",
    summary="[API-001] 회원 가입",
    description=(
        "권한: NONE. 14세 미만·이메일 중복·형식 오류는 400 VALIDATION_FAILED. "
        "gender(MALE|FEMALE|null, 선택)는 명세에 없는 추가 필드"
    ),
    status_code=201,
    response_model=SignupResponse,
)
def api_001(req: SignupRequest, db: Session = Depends(get_db)) -> SignupResponse:
    user = service.signup(db, req)
    return SignupResponse(user_id=user.id)


@router.post(
    "/auth/email-check",
    summary="[추가] 이메일 중복 확인",
    description=(
        "권한: NONE. 노션 명세에 없는 추가 API (2026-12-06, 팀 확인 필요). "
        "회원가입 첫 화면에서 이미 가입된 이메일을 바로 알려 준다. 형식 오류는 400 VALIDATION_FAILED. "
        "가입 여부를 알려 주므로 이메일 존재 여부가 드러난다 (요청 제한은 아직 없음)"
    ),
    response_model=EmailCheckResponse,
)
def email_check(req: EmailCheckRequest, db: Session = Depends(get_db)) -> EmailCheckResponse:
    return EmailCheckResponse(available=service.email_available(db, req.email))


@router.post(
    "/auth/login",
    summary="[API-002] 로그인",
    description="권한: NONE. 이메일·비밀번호 불일치는 401 UNAUTHENTICATED",
    response_model=LoginResponse,
)
def api_002(req: LoginRequest, db: Session = Depends(get_db)) -> LoginResponse:
    user, tokens = service.login(db, req)
    return LoginResponse(
        access_token=tokens.access_token,
        access_token_expires_in=tokens.access_token_expires_in,
        refresh_token=tokens.refresh_token,
        user=LoginUser(id=user.id, nickname=user.nickname, guild_id=user.guild_id),
    )


@router.post(
    "/auth/refresh",
    summary="[API-003] 토큰 재발급",
    description="권한: NONE. refresh 토큰도 새로 발급하고 이전 토큰은 폐기(rotation). "
    "만료·폐기된 토큰은 401 UNAUTHENTICATED",
    response_model=TokenResponse,
)
def api_003(req: RefreshRequest, db: Session = Depends(get_db)) -> TokenResponse:
    tokens = service.refresh(db, req.refresh_token)
    return TokenResponse(
        access_token=tokens.access_token,
        access_token_expires_in=tokens.access_token_expires_in,
        refresh_token=tokens.refresh_token,
    )


@router.post(
    "/auth/logout",
    summary="[API-004] 로그아웃",
    description="권한: PLAYER. 전달한 refresh 토큰을 폐기한다. Bearer 토큰이 없거나 유효하지 않으면 "
    "401 UNAUTHENTICATED",
    status_code=204,
)
def api_004(
    req: RefreshRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    service.logout(db, user.id, req.refresh_token)
    return Response(status_code=204)


@router.get(
    "/me",
    summary="[API-005] 내 계정 조회",
    description="권한: PLAYER. Bearer 토큰이 없거나 유효하지 않으면 401 UNAUTHENTICATED",
    response_model=MeResponse,
)
def api_005(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MeResponse:
    return MeResponse(
        id=user.id,
        nickname=user.nickname,
        birth_date=user.birth_date,
        roles=["PLAYER"],  # 지금은 가입한 사용자 모두 PLAYER. 운영자 역할은 admin API 구현 때
        guild_id=user.guild_id,
        is_guild_leader=guild_service.is_guild_leader(db, user),
        has_character=character_service.has_character(db, user.id),
    )


@router.delete(
    "/me",
    summary="[추가] 회원탈퇴",
    description=(
        "권한: PLAYER. 노션 명세에 없는 [추가] API (2026-12-05 이시은 요청, 팀 확인 필요). "
        "본문 { password }. 비밀번호가 틀리면 400 VALIDATION_FAILED(details.reason PASSWORD_MISMATCH), "
        "다른 길드원이 있는 길드장이면 409 INVALID_STATE(details.reason LEADER_MUST_DELEGATE). "
        "성공하면 204이고 계정과 기록이 지워져 같은 토큰·계정으로 다시 쓸 수 없다"
    ),
    status_code=204,
)
def delete_me(
    req: DeleteAccountRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    guild_id = service.delete_account(db, user.id, req.password)
    if guild_id is not None:
        guild_chat_service.disconnect_member(guild_id, user.id)
    return Response(status_code=204)

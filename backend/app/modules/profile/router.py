"""길드 프로필·프로필 사진 API. [추가] 노션 명세에 없음 — 제안·팀 확인 필요 (2026-12-07).

- GET  /guilds/{guildId}/profile   길드 분야(여러 개)·소개·공개 설정·사진 여부 (PLAYER)
- PUT  /guilds/{guildId}/profile   분야·소개·공개 설정 저장 (GUILD_LEADER)
- GET  /guilds/{guildId}/image     길드 대표 사진 (PLAYER), 없으면 404
- PUT  /guilds/{guildId}/image     길드 대표 사진 바꾸기 (GUILD_LEADER)
- GET  /users/{userId}/photo       프로필 사진 (PLAYER), 없으면 404
- PUT  /me/photo                   내 프로필 사진 바꾸기 (PLAYER)
- DELETE /me/photo                 내 프로필 사진 지우기 (PLAYER)
사진은 JSON { contentType, dataBase64 }로 주고받는다 (앱이 data URL로 바로 그림).
"""

import base64
import uuid

from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.errors import AppError
from app.modules.auth.dependencies import get_current_user
from app.modules.auth.models import User
from app.modules.guild.schemas import ErrorResponse
from app.modules.profile import service
from app.modules.profile.schemas import GuildProfileRead, GuildProfileUpdate, ImageRead, ImageUpload

router = APIRouter(
    tags=["profile"],
    responses={"4XX": {"model": ErrorResponse, "description": "공통 에러 본문 { code, message, details }"}},
)

def _not_found_guild() -> AppError:
    return AppError(404, "NOT_FOUND", "길드를 찾을 수 없습니다.")


def _not_leader() -> AppError:
    return AppError(403, "FORBIDDEN", "길드장만 바꿀 수 있습니다.")


def _profile(view: service.GuildProfileView) -> GuildProfileRead:
    return GuildProfileRead(
        fields=view.fields, intro=view.intro, is_public=view.is_public,
        has_image=view.has_image, image_updated_at=view.image_updated_at,
    )


def _image(img: service.StoredImage) -> ImageRead:
    return ImageRead(content_type=img.content_type, data_base64=base64.b64encode(img.data).decode(), updated_at=img.updated_at)


def _invalid_image(e: service.InvalidImage) -> AppError:
    return AppError(400, "VALIDATION_FAILED", "사진이 올바르지 않습니다.", {"reason": e.reason})


@router.get("/guilds/{guild_id}/profile", summary="[추가] 길드 프로필 조회", response_model=GuildProfileRead, response_model_by_alias=True)
def read_guild_profile(guild_id: uuid.UUID, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    try:
        return _profile(service.read_guild_profile(db, guild_id))
    except service.GuildNotFound:
        raise _not_found_guild()


@router.put(
    "/guilds/{guild_id}/profile",
    summary="[추가] 길드 프로필 저장 (분야 여러 개·소개·공개 설정)",
    description="권한: GUILD_LEADER. fields는 LOWER·UPPER·CORE·CARDIO 중 1~4개, 겹치면 400. intro는 60자 이하.",
    response_model=GuildProfileRead,
    response_model_by_alias=True,
)
def update_guild_profile(
    guild_id: uuid.UUID, body: GuildProfileUpdate, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    try:
        view = service.update_guild_profile(db, user.id, guild_id, list(body.fields), body.intro, body.is_public)
    except service.DuplicateField:
        raise AppError(400, "VALIDATION_FAILED", "입력값이 올바르지 않습니다.", {"reason": "분야가 겹칩니다."})
    except service.GuildNotFound:
        raise _not_found_guild()
    except service.NotGuildLeader:
        raise _not_leader()
    return _profile(view)


@router.get("/guilds/{guild_id}/image", summary="[추가] 길드 대표 사진", response_model=ImageRead, response_model_by_alias=True)
def read_guild_image(guild_id: uuid.UUID, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    try:
        img = service.guild_image(db, guild_id)
    except service.GuildNotFound:
        raise _not_found_guild()
    if img is None:
        raise AppError(404, "NOT_FOUND", "대표 사진이 없습니다.")
    return _image(img)


@router.put(
    "/guilds/{guild_id}/image",
    summary="[추가] 길드 대표 사진 바꾸기",
    description="권한: GUILD_LEADER. { contentType: image/jpeg|image/png, dataBase64 }, 2MB 이하.",
    response_model=GuildProfileRead,
    response_model_by_alias=True,
)
def update_guild_image(guild_id: uuid.UUID, body: ImageUpload, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    try:
        view = service.set_guild_image(db, user.id, guild_id, body.content_type, body.data_base64)
    except service.InvalidImage as e:
        raise _invalid_image(e)
    except service.GuildNotFound:
        raise _not_found_guild()
    except service.NotGuildLeader:
        raise _not_leader()
    return _profile(view)


@router.get("/users/{user_id}/photo", summary="[추가] 프로필 사진", response_model=ImageRead, response_model_by_alias=True)
def read_user_photo(user_id: uuid.UUID, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    img = service.user_photo(db, user_id)
    if img is None:
        raise AppError(404, "NOT_FOUND", "프로필 사진이 없습니다.")
    return _image(img)


@router.put(
    "/me/photo",
    summary="[추가] 내 프로필 사진 바꾸기",
    description="권한: PLAYER. { contentType: image/jpeg|image/png, dataBase64 }, 2MB 이하.",
    response_model=ImageRead,
    response_model_by_alias=True,
)
def update_my_photo(body: ImageUpload, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    try:
        return _image(service.set_user_photo(db, user.id, body.content_type, body.data_base64))
    except service.InvalidImage as e:
        raise _invalid_image(e)


@router.delete("/me/photo", summary="[추가] 내 프로필 사진 지우기", status_code=204)
def delete_my_photo(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    service.delete_user_photo(db, user.id)
    return Response(status_code=204)

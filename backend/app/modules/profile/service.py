"""길드 프로필·사용자 프로필 사진 규칙."""

import base64
import binascii
import uuid
from dataclasses import dataclass
from datetime import UTC, datetime

from sqlalchemy.orm import Session

from app.modules.auth.models import User
from app.modules.guild.models import Guild
from app.modules.profile.models import IMAGE_MAX_BYTES, GuildProfile, UserPhoto


class GuildNotFound(Exception):
    pass


class NotGuildLeader(Exception):
    pass


class DuplicateField(Exception):
    pass


class InvalidImage(Exception):
    """base64가 아니거나, 크기가 넘치거나, 실제 내용이 jpeg·png가 아님. reason에 이유."""

    def __init__(self, reason: str):
        super().__init__(reason)
        self.reason = reason


# 파일 첫 바이트로 실제 형식을 확인한다 (contentType만 믿지 않음)
_MAGIC = {"image/jpeg": b"\xff\xd8\xff", "image/png": b"\x89PNG\r\n\x1a\n"}


@dataclass(frozen=True)
class GuildProfileView:
    fields: list[str]
    intro: str | None
    is_public: bool
    has_image: bool
    image_updated_at: datetime | None


@dataclass(frozen=True)
class StoredImage:
    content_type: str
    data: bytes
    updated_at: datetime


def _decode_image(content_type: str, data_base64: str) -> bytes:
    try:
        data = base64.b64decode(data_base64, validate=True)
    except (binascii.Error, ValueError):
        raise InvalidImage("base64 형식이 아닙니다.")
    if not data:
        raise InvalidImage("사진이 비어 있습니다.")
    if len(data) > IMAGE_MAX_BYTES:
        raise InvalidImage(f"사진은 {IMAGE_MAX_BYTES // (1024 * 1024)}MB 이하여야 합니다.")
    if not data.startswith(_MAGIC[content_type]):
        raise InvalidImage("contentType과 사진 내용이 다릅니다.")
    return data


def _leader_guild(db: Session, user_id: uuid.UUID, guild_id: uuid.UUID) -> Guild:
    guild = db.get(Guild, guild_id)
    if guild is None:
        raise GuildNotFound(str(guild_id))
    if guild.leader_user_id != user_id:
        raise NotGuildLeader(str(user_id))
    return guild


def _view(profile: GuildProfile | None) -> GuildProfileView:
    if profile is None:
        return GuildProfileView(fields=[], intro=None, is_public=True, has_image=False, image_updated_at=None)
    return GuildProfileView(
        fields=list(profile.fields or []),
        intro=profile.intro,
        is_public=profile.is_public,
        has_image=profile.image is not None,
        image_updated_at=profile.image_updated_at,
    )


def _profile_for_update(db: Session, guild_id: uuid.UUID) -> GuildProfile:
    profile = db.get(GuildProfile, guild_id, with_for_update=True)
    if profile is None:
        profile = GuildProfile(guild_id=guild_id, fields=[], is_public=True)
        db.add(profile)
    return profile


def read_guild_profile(db: Session, guild_id: uuid.UUID) -> GuildProfileView:
    """로그인한 누구나 본다 (가입 전 길드 상세에서도 분야·소개를 보여 주려고). 프로필을 저장한 적 없으면 빈 값."""
    if db.get(Guild, guild_id) is None:
        raise GuildNotFound(str(guild_id))
    return _view(db.get(GuildProfile, guild_id))


def update_guild_profile(
    db: Session, user_id: uuid.UUID, guild_id: uuid.UUID, fields: list[str], intro: str | None, is_public: bool
) -> GuildProfileView:
    """길드장만 분야(여러 개)·소개·공개 설정을 저장한다. 같은 분야를 두 번 넣으면 DuplicateField."""
    if len(set(fields)) != len(fields):
        raise DuplicateField()
    _leader_guild(db, user_id, guild_id)
    profile = _profile_for_update(db, guild_id)
    profile.fields = list(fields)
    profile.intro = intro or None
    profile.is_public = is_public
    db.commit()
    return _view(profile)


def set_guild_image(db: Session, user_id: uuid.UUID, guild_id: uuid.UUID, content_type: str, data_base64: str) -> GuildProfileView:
    """길드장만 대표 사진을 바꾼다."""
    data = _decode_image(content_type, data_base64)
    _leader_guild(db, user_id, guild_id)
    profile = _profile_for_update(db, guild_id)
    profile.image = data
    profile.image_type = content_type
    profile.image_updated_at = datetime.now(UTC)
    db.commit()
    return _view(profile)


def guild_image(db: Session, guild_id: uuid.UUID) -> StoredImage | None:
    if db.get(Guild, guild_id) is None:
        raise GuildNotFound(str(guild_id))
    profile = db.get(GuildProfile, guild_id)
    if profile is None or profile.image is None or profile.image_type is None or profile.image_updated_at is None:
        return None
    return StoredImage(profile.image_type, profile.image, profile.image_updated_at)


def set_user_photo(db: Session, user_id: uuid.UUID, content_type: str, data_base64: str) -> StoredImage:
    """본인 프로필 사진을 바꾼다."""
    data = _decode_image(content_type, data_base64)
    photo = db.get(UserPhoto, user_id, with_for_update=True)
    now = datetime.now(UTC)
    if photo is None:
        photo = UserPhoto(user_id=user_id, image=data, image_type=content_type, updated_at=now)
        db.add(photo)
    else:
        photo.image, photo.image_type, photo.updated_at = data, content_type, now
    db.commit()
    return StoredImage(content_type, data, now)


def user_photo(db: Session, user_id: uuid.UUID) -> StoredImage | None:
    """로그인한 누구나 본다 (길드원 목록·채팅에서 쓸 수 있게). 없는 사용자도 None."""
    if db.get(User, user_id) is None:
        return None
    photo = db.get(UserPhoto, user_id)
    return None if photo is None else StoredImage(photo.image_type, photo.image, photo.updated_at)


def delete_user_photo(db: Session, user_id: uuid.UUID) -> None:
    photo = db.get(UserPhoto, user_id)
    if photo is not None:
        db.delete(photo)
        db.commit()

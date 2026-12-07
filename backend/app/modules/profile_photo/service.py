"""프로필 사진 저장·조회·삭제 [추가]. 본인 사진만 다룬다 (길드원에게 보일지는 팀 결정 전)."""

import base64
import binascii
import uuid

from sqlalchemy import delete, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.modules.profile_photo.models import ProfilePhoto

MAX_BYTES = 2 * 1024 * 1024  # 2MB [제안]

# 파일 첫 바이트로 실제 형식을 확인한다 (contentType만 믿지 않음)
_SIGNATURES = {
    "image/jpeg": b"\xff\xd8\xff",
    "image/png": b"\x89PNG\r\n\x1a\n",
}


def _invalid(reason: str) -> AppError:
    return AppError(400, "VALIDATION_FAILED", "입력값이 올바르지 않습니다.", {"reason": reason})


def save(db: Session, user_id: uuid.UUID, content_type: str, encoded: str) -> ProfilePhoto:
    try:
        data = base64.b64decode(encoded, validate=True)
    except (binascii.Error, ValueError):
        raise _invalid("INVALID_BASE64")
    if not data:
        raise _invalid("INVALID_BASE64")
    if len(data) > MAX_BYTES:
        raise _invalid("PHOTO_TOO_LARGE")
    if not data.startswith(_SIGNATURES[content_type]):
        raise _invalid("UNSUPPORTED_IMAGE")

    # 이미 있으면 바꾼다 (같은 사용자의 동시 요청도 한 행만 남음)
    stmt = insert(ProfilePhoto).values(user_id=user_id, content_type=content_type, data=data)
    stmt = stmt.on_conflict_do_update(
        index_elements=[ProfilePhoto.user_id],
        set_={"content_type": content_type, "data": data, "updated_at": stmt.excluded.updated_at},
    )
    db.execute(stmt)
    db.commit()
    return get(db, user_id)


def get(db: Session, user_id: uuid.UUID) -> ProfilePhoto:
    photo = db.scalars(
        select(ProfilePhoto).where(ProfilePhoto.user_id == user_id).execution_options(populate_existing=True)
    ).one_or_none()
    if photo is None:
        raise AppError(404, "NOT_FOUND", "프로필 사진이 없습니다.")
    return photo


def remove(db: Session, user_id: uuid.UUID) -> None:
    db.execute(delete(ProfilePhoto).where(ProfilePhoto.user_id == user_id))
    db.commit()

"""프로필 사진 API [추가]. 노션 API 명세에 없음 (2026-12-07 이시은 요청, 팀 확인 필요).

PUT /me/profile-photo 저장(있으면 바꿈), GET 조회, DELETE 삭제. 권한: PLAYER, 본인 사진만.
"""

import base64

from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.modules.auth.dependencies import get_current_user
from app.modules.auth.models import User
from app.modules.character.schemas import ErrorResponse
from app.modules.profile_photo import service
from app.modules.profile_photo.schemas import ProfilePhotoRead, ProfilePhotoUpload

router = APIRouter(
    tags=["profile-photo"],
    responses={"4XX": {"model": ErrorResponse, "description": "공통 에러 본문 { code, message, details }"}},
)


def _read(photo) -> ProfilePhotoRead:
    return ProfilePhotoRead(
        content_type=photo.content_type,
        base64=base64.b64encode(photo.data).decode("ascii"),
        updated_at=photo.updated_at,
    )


@router.put(
    "/me/profile-photo",
    summary="[추가] 내 프로필 사진 저장",
    description=(
        "권한: PLAYER. contentType은 image/jpeg·image/png, base64는 사진 본문(2MB 이하). "
        "형식이 맞지 않으면 400 VALIDATION_FAILED (reason INVALID_BASE64 / PHOTO_TOO_LARGE / UNSUPPORTED_IMAGE)."
    ),
    response_model=ProfilePhotoRead,
    response_model_by_alias=True,
)
def put_profile_photo(
    body: ProfilePhotoUpload,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return _read(service.save(db, user.id, body.content_type, body.base64))


@router.get(
    "/me/profile-photo",
    summary="[추가] 내 프로필 사진 조회",
    description="권한: PLAYER. 사진이 없으면 404 NOT_FOUND.",
    response_model=ProfilePhotoRead,
    response_model_by_alias=True,
)
def get_profile_photo(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _read(service.get(db, user.id))


@router.delete(
    "/me/profile-photo",
    summary="[추가] 내 프로필 사진 삭제",
    description="권한: PLAYER. 사진이 없어도 204.",
    status_code=204,
)
def delete_profile_photo(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Response:
    service.remove(db, user.id)
    return Response(status_code=204)

"""프로필 사진 API 입출력 [추가]. 사진은 base64 문자열로 주고받는다
(파일 업로드(multipart)용 라이브러리가 의존성에 없어서. 팀 확인 필요)."""

from datetime import datetime
from typing import Literal

from pydantic import Field

from app.modules.auth.schemas import CamelModel

ContentType = Literal["image/jpeg", "image/png"]


class ProfilePhotoUpload(CamelModel):
    content_type: ContentType
    # data URL 앞부분(data:image/jpeg;base64,) 없이 base64 본문만. 2MB 사진 ≈ 2.8MB 문자열
    base64: str = Field(min_length=1, max_length=3_000_000)


class ProfilePhotoRead(CamelModel):
    content_type: ContentType
    base64: str
    updated_at: datetime

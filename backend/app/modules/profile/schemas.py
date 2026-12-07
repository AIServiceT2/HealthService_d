"""프로필 API 입출력. JSON 키는 camelCase, 파이썬 안에서는 snake_case."""

from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from pydantic.alias_generators import to_camel

from app.modules.profile.models import GUILD_FIELDS, INTRO_MAX_LENGTH

GuildField = Literal["LOWER", "UPPER", "CORE", "CARDIO"]
assert set(GuildField.__args__) == set(GUILD_FIELDS)  # type: ignore[attr-defined]


class _CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, extra="forbid")


class GuildProfileUpdate(_CamelModel):
    """길드 프로필 저장 요청: { fields, intro, isPublic }. fields는 1~4개, 겹치면 안 됨."""

    fields: list[GuildField] = Field(min_length=1, max_length=len(GUILD_FIELDS))
    intro: Annotated[str, StringConstraints(strip_whitespace=True, max_length=INTRO_MAX_LENGTH)] | None = None
    is_public: bool = True


class GuildProfileRead(_CamelModel):
    """길드 프로필 응답: { fields, intro, isPublic, hasImage, imageUpdatedAt }."""

    fields: list[str]
    intro: str | None
    is_public: bool
    has_image: bool
    image_updated_at: datetime | None


class ImageUpload(_CamelModel):
    """사진 올리기 요청: { contentType, dataBase64 }. jpeg·png, 2MB 이하."""

    content_type: Literal["image/jpeg", "image/png"]
    data_base64: str = Field(min_length=1)


class ImageRead(_CamelModel):
    """사진 응답: { contentType, dataBase64, updatedAt }. 앱은 data URL로 그린다."""

    content_type: str
    data_base64: str
    updated_at: datetime

"""길드 프로필(분야·소개·공개 설정·대표 사진)과 사용자 프로필 사진. [추가] 노션 ERD에 없음 — 팀 확인 필요 (2026-12-07).

전에는 분야·공개 설정을 화면에서만 고르고 버렸고, 길드 소개·프로필 사진은 그 기기에만 저장해
다른 길드원·다른 기기에서 보이지 않았다. 서버에 저장해 어디서나 보이게 한다.

- 저장소에 마이그레이션 도구가 없고 테이블은 create_all로 만든다. create_all은 이미 있는 테이블에
  칸을 더하지 못하므로 guild·app_user에 칸을 붙이지 않고 새 테이블로 둔다.
- 사진은 DB(BYTEA)에 넣는다. 배포 서버(Render Free)의 디스크는 다시 시작하면 지워지기 때문.
  크기는 IMAGE_MAX_BYTES로 제한한다. 외부 저장소로 옮길지는 팀 확인 필요.
"""

import uuid
from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, LargeBinary, String
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base

# 길드 분야 (시안 '길드 만들기 2/3'의 하체·상체·코어·유산소). 여러 개 고를 수 있다 [제안·팀 확인 필요]
GUILD_FIELDS = ("LOWER", "UPPER", "CORE", "CARDIO")
INTRO_MAX_LENGTH = 60  # 시안 입력칸 maxLength
IMAGE_TYPES = ("image/jpeg", "image/png")
IMAGE_MAX_BYTES = 2 * 1024 * 1024  # 2MB [제안]. 앱은 줄인 사진(quality 0.6, 정사각형)을 보낸다


class GuildProfile(Base):
    __tablename__ = "guild_profile"

    guild_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("guild.id", ondelete="CASCADE"), primary_key=True)
    fields: Mapped[list[str]] = mapped_column(ARRAY(String(16)), default=list)
    intro: Mapped[str | None] = mapped_column(String(INTRO_MAX_LENGTH))
    is_public: Mapped[bool] = mapped_column(Boolean, default=True)
    image: Mapped[bytes | None] = mapped_column(LargeBinary)
    image_type: Mapped[str | None] = mapped_column(String(16))
    image_updated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class UserPhoto(Base):
    __tablename__ = "user_photo"

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("app_user.id", ondelete="CASCADE"), primary_key=True)
    image: Mapped[bytes] = mapped_column(LargeBinary)
    image_type: Mapped[str] = mapped_column(String(16))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))

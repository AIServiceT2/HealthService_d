"""프로필 사진 (profile_photo) [추가]. 노션 ERD·DATA-MODEL.md에 없음 (2026-12-07 이시은 요청, 팀 확인 필요).

app_user에 칼럼을 더하지 않고 표를 따로 둔다. 서버에 마이그레이션 도구가 없어
create_all은 없는 표만 만들고 기존 표에 칼럼을 더하지 못하기 때문이다.
Render Free 디스크는 재시작하면 지워지므로 파일이 아니라 DB(BYTEA)에 둔다.
"""

import uuid
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, LargeBinary, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base


class ProfilePhoto(Base):
    __tablename__ = "profile_photo"

    # 사용자 1명당 1장. 탈퇴(DELETE /me)하면 함께 지워진다
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("app_user.id", ondelete="CASCADE"), primary_key=True
    )
    content_type: Mapped[str] = mapped_column(String(32))
    data: Mapped[bytes] = mapped_column(LargeBinary)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

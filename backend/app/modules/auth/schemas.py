"""auth 입출력. JSON 필드는 노션 명세대로 camelCase, 파이썬 이름은 snake_case."""

import uuid
from datetime import date
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from pydantic.alias_generators import to_camel

# email-validator 패키지 없이 기본 형식만 검사한다
EMAIL_PATTERN = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"


class CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class SignupRequest(CamelModel):
    provider: Literal["EMAIL"]
    email: str = Field(pattern=EMAIL_PATTERN, max_length=254)
    password: str = Field(min_length=8, max_length=64)
    # 앞뒤 공백을 지운 뒤 2~12자 (캐릭터·길드 이름과 같은 방식). 공백만 있으면 400
    nickname: Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=12)]
    birth_date: date
    # [추가] 선택 항목. 보내지 않거나 null이면 '선택하지 않음' (노션 API-001에 없음, 2026-11-11 팀 요청)
    gender: Literal["MALE", "FEMALE"] | None = None


class EmailCheckRequest(CamelModel):
    """[추가] 이메일 중복 확인 요청 (노션 명세에 없음, 2026-12-06)."""

    email: Annotated[str, StringConstraints(strip_whitespace=True, max_length=254, pattern=EMAIL_PATTERN)]


class EmailCheckResponse(CamelModel):
    available: bool


class SignupResponse(CamelModel):
    user_id: uuid.UUID


class LoginRequest(CamelModel):
    provider: Literal["EMAIL"]
    email: str = Field(min_length=1, max_length=254)
    password: str = Field(min_length=1, max_length=64)


class TokenResponse(CamelModel):
    access_token: str
    access_token_expires_in: int
    refresh_token: str


class DeleteAccountRequest(CamelModel):
    """[추가] 회원탈퇴 (노션 명세에 없음, 2026-12-05 이시은 요청). 본인 확인용 비밀번호를 다시 받는다."""

    password: str = Field(min_length=1, max_length=64)


class RefreshRequest(CamelModel):
    refresh_token: str = Field(min_length=1, max_length=256)


class LoginUser(CamelModel):
    id: uuid.UUID
    nickname: str
    guild_id: uuid.UUID | None


class LoginResponse(TokenResponse):
    user: LoginUser


class MeResponse(CamelModel):
    id: uuid.UUID
    nickname: str
    birth_date: date
    roles: list[str]
    guild_id: uuid.UUID | None
    is_guild_leader: bool
    has_character: bool

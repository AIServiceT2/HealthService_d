"""전투 API 입출력. JSON 키는 노션 API 명세서대로 camelCase."""

import uuid
from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


class _CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class EnemyRead(_CamelModel):
    name: str
    hp_max: int
    hp: int


class DungeonProgressRead(_CamelModel):
    total_damage: int


class DungeonRead(_CamelModel):
    """API-045 응답 200: { id, name, enemy: { name, hpMax, hp }, myProgress: { totalDamage } }."""

    id: uuid.UUID
    name: str
    enemy: EnemyRead
    my_progress: DungeonProgressRead


class GuildBossRead(_CamelModel):
    """API-046 응답 200: { bossId, status, hpMax, hp, guildTotalDamage, weekStart, weekEnd }."""

    boss_id: uuid.UUID
    status: Literal["ACTIVE", "DEFEATED"]
    hp_max: int
    hp: int
    guild_total_damage: int
    week_start: date
    week_end: date
    # [추가] 2026-12-07: 보스 이름 (가안, battle/catalog.py)
    enemy_name: str | None = None


class SubmissionTargetRead(_CamelModel):
    """[추가] 제출건의 공략 대상과 지금 체력."""

    type: Literal["DUNGEON", "BOSS"]
    id: uuid.UUID
    name: str
    enemy_name: str
    hp_max: int
    hp: int
    damage: int | None = None


class SubmissionTargetResponse(_CamelModel):
    """[추가] GET /submissions/{id}/target 응답: { target } (대상을 고르지 않았으면 null)."""

    target: SubmissionTargetRead | None


class ErrorResponse(BaseModel):
    """노션 API 명세서 공통 에러 본문: { code, message, details }."""

    code: str
    message: str
    details: dict | list | None = None

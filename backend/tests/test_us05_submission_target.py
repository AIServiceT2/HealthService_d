"""[추가] GET /submissions/{id}/target — 제출건의 공략 대상과 남은 체력 (2026-12-07).

리플레이·결과 카드·보상 미리보기가 대상 이름과 체력을 보여 주려고 쓴다 (backlog US-05 화면).
던전은 개인 진행(API-045), 보스는 길드 합계(API-046)와 같은 계산이다.
"""

import uuid

from app.modules.battle.catalog import DEMO_DUNGEON_ID
from tests.battle_helpers import rewarded
from tests.character_helpers import new_player
from tests.guild_helpers import new_guild
from tests.submission_helpers import new_submission


def _target(client, submission_id, headers):
    return client.get(f"/submissions/{submission_id}/target", headers=headers)


def test_us05_target_dungeon_shows_enemy_and_hp_after_this_damage(client, db):
    submission_id, headers = rewarded(client, db, target=("DUNGEON", DEMO_DUNGEON_ID))

    res = _target(client, submission_id, headers)

    assert res.status_code == 200
    assert res.json()["target"] == {
        "type": "DUNGEON",
        "id": str(DEMO_DUNGEON_ID),
        "name": "초원 던전",
        "enemyName": "고블린",
        "hpMax": 5000,
        "hp": 4100,
        "damage": 900,
    }


def test_us05_target_boss_uses_guild_total(client, db):
    guild_id, _, leader = new_guild(client)
    boss_id = client.get(f"/guilds/{guild_id}/boss", headers=leader).json()["bossId"]
    submission_id, _ = rewarded(client, db, target=("BOSS", uuid.UUID(boss_id)), headers=leader)

    body = _target(client, submission_id, leader).json()["target"]

    assert body["type"] == "BOSS"
    assert body["enemyName"] == "리퍼"
    assert body["hpMax"] == 50000
    assert body["hp"] == 49100
    assert body["damage"] == 900


def test_us05_target_null_when_no_target_and_damage_null_before_snapshot(client):
    submission_id, headers = new_submission(client)

    res = _target(client, submission_id, headers)

    assert res.status_code == 200
    assert res.json() == {"target": None}


def test_us05_target_other_user_is_403(client, db):
    submission_id, _ = rewarded(client, db, target=("DUNGEON", DEMO_DUNGEON_ID))
    _, other = new_player(client)

    assert _target(client, submission_id, other).status_code == 403


def test_us05_target_unknown_is_404(client):
    _, headers = new_player(client)

    assert _target(client, uuid.uuid4(), headers).status_code == 404


def test_us02_l3_input_has_target_enemy_name(client, db, monkeypatch):
    """L3 입력의 적 이름은 공략 대상의 적 이름 (03 3-4 L3: 적 이름 허용). 수치·닉네임은 여전히 없음."""
    from app.modules.llm import service as llm_service
    from app.modules.submission.models import WorkoutSubmission

    submission_id, _ = rewarded(client, db, target=("DUNGEON", DEMO_DUNGEON_ID))
    payload = llm_service._l3_input(db, db.get(WorkoutSubmission, uuid.UUID(submission_id)))

    assert payload == {"skillName": "충격파 스톰프", "exerciseName": "스쿼트", "enemyName": "고블린", "weaknessHit": False}

"""[추가] 지금 쓸 수 있는 초대 코드 조회 — GET /guilds/{guildId}/invitations/current.

노션 명세에 없는 API (2026-12-07, 초대 화면을 열 때마다 코드가 바뀌던 문제). 길드는 US 번호가 없는
F-01이라 test_api012_guild_invitation.py처럼 테스트 이름에 API ID를 쓴다. API-012 테스트는 고치지 않는다.
"""

from datetime import UTC, datetime, timedelta

from app.modules.guild.models import GuildInvitation
from tests.guild_helpers import add_member, issue_code, new_guild


def _current(client, guild_id, headers):
    return client.get(f"/guilds/{guild_id}/invitations/current", headers=headers)


def test_api012_current_returns_issued_code(client):
    guild_id, _, headers = new_guild(client)
    code = issue_code(client, guild_id, headers)

    res = _current(client, guild_id, headers)

    assert res.status_code == 200
    assert set(res.json()) == {"inviteCode", "expiresAt"}
    assert res.json()["inviteCode"] == code


def test_api012_current_is_same_each_time(client):
    guild_id, _, headers = new_guild(client)
    code = issue_code(client, guild_id, headers)

    codes = {_current(client, guild_id, headers).json()["inviteCode"] for _ in range(3)}

    assert codes == {code}


def test_api012_current_picks_latest_expiry(client):
    guild_id, _, headers = new_guild(client)
    issue_code(client, guild_id, headers, hours=24)
    longer = issue_code(client, guild_id, headers, hours=72)

    assert _current(client, guild_id, headers).json()["inviteCode"] == longer


def test_api012_current_without_code_is_404(client):
    guild_id, _, headers = new_guild(client)

    res = _current(client, guild_id, headers)

    assert res.status_code == 404
    assert res.json()["code"] == "NOT_FOUND"


def test_api012_current_skips_expired_code(client, db):
    guild_id, _, headers = new_guild(client)
    code = issue_code(client, guild_id, headers)
    db.get(GuildInvitation, code).expires_at = datetime.now(UTC) - timedelta(seconds=1)
    db.commit()

    assert _current(client, guild_id, headers).status_code == 404


def test_api012_current_member_is_403(client, db):
    guild_id, _, headers = new_guild(client)
    issue_code(client, guild_id, headers)
    _, member_headers = add_member(client, db, guild_id)

    res = _current(client, guild_id, member_headers)

    assert res.status_code == 403
    assert res.json()["code"] == "FORBIDDEN"


def test_api012_current_without_token_is_401(client):
    guild_id, _, _ = new_guild(client)

    assert _current(client, guild_id, {}).status_code == 401

"""회원탈퇴 DELETE /me — 노션 명세에 없는 [추가] API (2026-12-05 이시은 요청, 팀 확인 필요).

backlog에 해당 스토리(US)가 없어 테스트 이름에 US 번호 대신 기능 이름을 쓴다 (CODE-STYLE 6번과 다름, 팀 확인 필요).
"""

from tests.character_helpers import new_player
from tests.guild_helpers import issue_code, join_with_code, new_guild

PASSWORD = "example-password"  # tests/character_helpers.new_player의 비밀번호


def _delete(client, headers, password=PASSWORD):
    return client.request("DELETE", "/me", json={"password": password}, headers=headers)


def test_account_delete_204_and_token_no_longer_works(client):
    _, headers = new_player(client)

    res = _delete(client, headers)

    assert res.status_code == 204
    assert res.content == b""
    # 계정이 지워져 같은 토큰으로는 아무것도 할 수 없다
    assert client.get("/me", headers=headers).status_code == 401


def test_account_delete_cannot_log_in_again(client):
    email = "delete-me@example.com"
    client.post("/auth/signup", json={
        "provider": "EMAIL", "email": email, "password": PASSWORD, "nickname": "탈퇴할사람", "birthDate": "2010-03-14",
    })
    login = client.post("/auth/login", json={"provider": "EMAIL", "email": email, "password": PASSWORD}).json()
    headers = {"Authorization": f"Bearer {login['accessToken']}"}

    assert _delete(client, headers).status_code == 204

    again = client.post("/auth/login", json={"provider": "EMAIL", "email": email, "password": PASSWORD})
    assert again.status_code == 401
    # 리프레시 토큰도 함께 지워진다
    assert client.post("/auth/refresh", json={"refreshToken": login["refreshToken"]}).status_code == 401
    # 같은 이메일로 다시 가입할 수 있다
    signup = client.post("/auth/signup", json={
        "provider": "EMAIL", "email": email, "password": PASSWORD, "nickname": "다시가입", "birthDate": "2010-03-14",
    })
    assert signup.status_code == 201


def test_account_delete_wrong_password_is_400_and_keeps_account(client):
    _, headers = new_player(client)

    res = _delete(client, headers, password="wrong-password")

    assert res.status_code == 400
    assert res.json()["code"] == "VALIDATION_FAILED"
    assert res.json()["details"]["reason"] == "PASSWORD_MISMATCH"
    assert client.get("/me", headers=headers).status_code == 200


def test_account_delete_without_token_is_401(client):
    res = client.request("DELETE", "/me", json={"password": PASSWORD})

    assert res.status_code == 401


def test_account_delete_removes_character(client):
    _, headers = new_player(client)
    assert client.post("/characters", json={"avatarId": "AVATAR_PANTS"}, headers=headers).status_code == 201

    assert _delete(client, headers).status_code == 204


def test_account_delete_member_leaves_guild(client):
    guild_id, _, leader = new_guild(client)
    _, member = join_with_code(client, guild_id, leader)

    assert _delete(client, member).status_code == 204

    assert client.get(f"/guilds/{guild_id}", headers=leader).json()["memberCount"] == 1


def test_account_delete_leader_with_members_is_409(client):
    guild_id, _, leader = new_guild(client)
    join_with_code(client, guild_id, leader)

    res = _delete(client, leader)

    assert res.status_code == 409
    assert res.json()["code"] == "INVALID_STATE"
    assert res.json()["details"]["reason"] == "LEADER_MUST_DELEGATE"
    assert client.get(f"/guilds/{guild_id}", headers=leader).json()["memberCount"] == 2


def test_account_delete_leader_alone_deletes_guild(client):
    guild_id, _, leader = new_guild(client)
    issue_code(client, guild_id, leader)  # 초대 코드가 남아 있어도 지워진다

    assert _delete(client, leader).status_code == 204

    _, other = new_player(client)
    assert client.get(f"/guilds/{guild_id}", headers=other).status_code in (403, 404)


def test_account_delete_after_delegating_leader(client):
    guild_id, leader_id, leader = new_guild(client)
    member_id, member = join_with_code(client, guild_id, leader)  # 길드장이 만든 초대 코드가 남아 있다
    assert client.post(f"/guilds/{guild_id}/leader", json={"userId": str(member_id)}, headers=leader).status_code == 200

    assert _delete(client, leader).status_code == 204

    info = client.get(f"/guilds/{guild_id}", headers=member).json()
    assert info["memberCount"] == 1
    assert info["leader"]["userId"] == str(member_id)

"""[추가] 길드 프로필(분야 여러 개·소개·공개 설정·대표 사진)과 프로필 사진 API (2026-12-07).

노션 명세·backlog 스토리에 없는 API라 US 번호가 없다 (F-01 회원·캐릭터·길드). 팀 확인 필요.
"""

import base64
import uuid

from tests.character_helpers import new_player
from tests.guild_helpers import add_member, new_guild

PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32
JPEG = b"\xff\xd8\xff\xe0" + b"\x00" * 32


def _b64(data: bytes) -> str:
    return base64.b64encode(data).decode()


# ── 길드 프로필 ──
def test_guild_profile_defaults_when_never_saved(client):
    guild_id, _, headers = new_guild(client)

    res = client.get(f"/guilds/{guild_id}/profile", headers=headers)

    assert res.status_code == 200
    assert res.json() == {"fields": [], "intro": None, "isPublic": True, "hasImage": False, "imageUpdatedAt": None}


def test_guild_profile_leader_saves_several_fields(client):
    guild_id, _, headers = new_guild(client)

    res = client.put(
        f"/guilds/{guild_id}/profile",
        json={"fields": ["LOWER", "CORE", "CARDIO"], "intro": "  매일 스쿼트  ", "isPublic": False},
        headers=headers,
    )

    assert res.status_code == 200
    again = client.get(f"/guilds/{guild_id}/profile", headers=headers).json()
    assert again["fields"] == ["LOWER", "CORE", "CARDIO"]
    assert again["intro"] == "매일 스쿼트"
    assert again["isPublic"] is False


def test_guild_profile_other_player_can_read(client):
    guild_id, _, headers = new_guild(client)
    client.put(f"/guilds/{guild_id}/profile", json={"fields": ["UPPER"]}, headers=headers)
    _, outsider = new_player(client)

    res = client.get(f"/guilds/{guild_id}/profile", headers=outsider)

    assert res.status_code == 200
    assert res.json()["fields"] == ["UPPER"]


def test_guild_profile_member_cannot_save(client, db):
    guild_id, _, _ = new_guild(client)
    _, member = add_member(client, db, guild_id)

    res = client.put(f"/guilds/{guild_id}/profile", json={"fields": ["UPPER"]}, headers=member)

    assert res.status_code == 403


def test_guild_profile_rejects_bad_fields(client):
    guild_id, _, headers = new_guild(client)
    url = f"/guilds/{guild_id}/profile"

    assert client.put(url, json={"fields": []}, headers=headers).status_code == 400
    assert client.put(url, json={"fields": ["LOWER", "LOWER"]}, headers=headers).status_code == 400
    assert client.put(url, json={"fields": ["YOGA"]}, headers=headers).status_code == 400
    assert client.put(url, json={"fields": ["LOWER"], "intro": "가" * 61}, headers=headers).status_code == 400


def test_guild_profile_unknown_guild_is_404(client):
    _, headers = new_player(client)

    assert client.get(f"/guilds/{uuid.uuid4()}/profile", headers=headers).status_code == 404


# ── 길드 대표 사진 ──
def test_guild_image_leader_uploads_and_anyone_reads(client):
    guild_id, _, headers = new_guild(client)
    _, outsider = new_player(client)

    assert client.get(f"/guilds/{guild_id}/image", headers=outsider).status_code == 404
    up = client.put(f"/guilds/{guild_id}/image", json={"contentType": "image/png", "dataBase64": _b64(PNG)}, headers=headers)
    assert up.status_code == 200
    assert up.json()["hasImage"] is True

    res = client.get(f"/guilds/{guild_id}/image", headers=outsider)
    assert res.status_code == 200
    assert res.json()["contentType"] == "image/png"
    assert base64.b64decode(res.json()["dataBase64"]) == PNG


def test_guild_image_member_cannot_upload(client, db):
    guild_id, _, _ = new_guild(client)
    _, member = add_member(client, db, guild_id)

    res = client.put(f"/guilds/{guild_id}/image", json={"contentType": "image/png", "dataBase64": _b64(PNG)}, headers=member)

    assert res.status_code == 403


def test_guild_image_keeps_profile_fields(client):
    guild_id, _, headers = new_guild(client)
    client.put(f"/guilds/{guild_id}/profile", json={"fields": ["CORE"], "intro": "소개"}, headers=headers)

    client.put(f"/guilds/{guild_id}/image", json={"contentType": "image/jpeg", "dataBase64": _b64(JPEG)}, headers=headers)

    profile = client.get(f"/guilds/{guild_id}/profile", headers=headers).json()
    assert profile["fields"] == ["CORE"]
    assert profile["intro"] == "소개"
    assert profile["hasImage"] is True


# ── 프로필 사진 ──
def test_user_photo_upload_read_delete(client):
    user_id, headers = new_player(client)
    _, other = new_player(client)
    url = f"/users/{user_id}/photo"

    assert client.get(url, headers=other).status_code == 404
    assert client.put("/me/photo", json={"contentType": "image/jpeg", "dataBase64": _b64(JPEG)}, headers=headers).status_code == 200
    res = client.get(url, headers=other)
    assert res.status_code == 200
    assert base64.b64decode(res.json()["dataBase64"]) == JPEG

    # 바꾸면 새 사진
    client.put("/me/photo", json={"contentType": "image/png", "dataBase64": _b64(PNG)}, headers=headers)
    assert client.get(url, headers=other).json()["contentType"] == "image/png"

    assert client.delete("/me/photo", headers=headers).status_code == 204
    assert client.get(url, headers=other).status_code == 404


def test_photo_rejects_bad_images(client):
    _, headers = new_player(client)

    # base64가 아님
    assert client.put("/me/photo", json={"contentType": "image/png", "dataBase64": "@@@"}, headers=headers).status_code == 400
    # 형식과 내용이 다름
    assert client.put("/me/photo", json={"contentType": "image/png", "dataBase64": _b64(JPEG)}, headers=headers).status_code == 400
    # 허용하지 않는 형식
    assert client.put("/me/photo", json={"contentType": "image/gif", "dataBase64": _b64(PNG)}, headers=headers).status_code == 400
    # 2MB 초과
    big = PNG + b"\x00" * (2 * 1024 * 1024)
    assert client.put("/me/photo", json={"contentType": "image/png", "dataBase64": _b64(big)}, headers=headers).status_code == 400


def test_photo_requires_login(client):
    user_id, _ = new_player(client)

    assert client.get(f"/users/{user_id}/photo").status_code == 401
    assert client.put("/me/photo", json={"contentType": "image/png", "dataBase64": _b64(PNG)}).status_code == 401

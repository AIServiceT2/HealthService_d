"""프로필 사진 PUT·GET·DELETE /me/profile-photo — 노션 명세에 없는 [추가] API (2026-12-07 이시은 요청, 팀 확인 필요).

backlog에 해당 스토리(US)가 없어 테스트 이름에 US 번호 대신 기능 이름을 쓴다 (test_account_delete.py와 같음).
"""

import base64

from tests.character_helpers import new_player

JPEG = b"\xff\xd8\xff\xe0" + b"jpeg-body" * 10
PNG = b"\x89PNG\r\n\x1a\n" + b"png-body" * 10
URL = "/me/profile-photo"


def _b64(data: bytes) -> str:
    return base64.b64encode(data).decode("ascii")


def _put(client, headers, data=JPEG, content_type="image/jpeg"):
    return client.put(URL, json={"contentType": content_type, "base64": _b64(data)}, headers=headers)


def test_profile_photo_save_then_read_same_bytes(client):
    _, headers = new_player(client)

    saved = _put(client, headers)
    assert saved.status_code == 200
    assert saved.json()["contentType"] == "image/jpeg"

    res = client.get(URL, headers=headers)
    assert res.status_code == 200
    assert base64.b64decode(res.json()["base64"]) == JPEG
    assert res.json()["updatedAt"]


def test_profile_photo_save_again_replaces(client):
    _, headers = new_player(client)
    _put(client, headers)

    assert _put(client, headers, PNG, "image/png").status_code == 200

    res = client.get(URL, headers=headers).json()
    assert res["contentType"] == "image/png"
    assert base64.b64decode(res["base64"]) == PNG


def test_profile_photo_none_is_404(client):
    _, headers = new_player(client)

    res = client.get(URL, headers=headers)

    assert res.status_code == 404
    assert res.json()["code"] == "NOT_FOUND"


def test_profile_photo_only_own_photo(client):
    _, mine = new_player(client)
    _, other = new_player(client)
    _put(client, mine)

    assert client.get(URL, headers=other).status_code == 404


def test_profile_photo_delete(client):
    _, headers = new_player(client)
    _put(client, headers)

    assert client.delete(URL, headers=headers).status_code == 204
    assert client.get(URL, headers=headers).status_code == 404
    # 없을 때 지워도 204
    assert client.delete(URL, headers=headers).status_code == 204


def test_profile_photo_too_large_is_400(client):
    _, headers = new_player(client)
    big = b"\xff\xd8\xff" + b"0" * (2 * 1024 * 1024)

    res = _put(client, headers, big)

    assert res.status_code == 400
    assert res.json()["details"]["reason"] == "PHOTO_TOO_LARGE"


def test_profile_photo_not_an_image_is_400(client):
    _, headers = new_player(client)

    res = _put(client, headers, b"not an image at all")

    assert res.status_code == 400
    assert res.json()["details"]["reason"] == "UNSUPPORTED_IMAGE"


def test_profile_photo_bad_base64_is_400(client):
    _, headers = new_player(client)

    res = client.put(URL, json={"contentType": "image/jpeg", "base64": "###"}, headers=headers)

    assert res.status_code == 400
    assert res.json()["details"]["reason"] == "INVALID_BASE64"


def test_profile_photo_other_type_is_400(client):
    _, headers = new_player(client)

    res = _put(client, headers, content_type="image/gif")

    assert res.status_code == 400
    assert res.json()["code"] == "VALIDATION_FAILED"


def test_profile_photo_without_token_is_401(client):
    assert client.get(URL).status_code == 401
    assert client.put(URL, json={"contentType": "image/jpeg", "base64": _b64(JPEG)}).status_code == 401
    assert client.delete(URL).status_code == 401


def test_profile_photo_removed_with_account(client, db):
    from app.modules.profile_photo.models import ProfilePhoto

    user_id, headers = new_player(client)
    _put(client, headers)

    assert client.request("DELETE", "/me", json={"password": "example-password"}, headers=headers).status_code == 204
    assert db.get(ProfilePhoto, user_id) is None

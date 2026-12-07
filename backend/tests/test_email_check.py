"""이메일 중복 확인 POST /auth/email-check — 노션 명세에 없는 [추가] API (2026-12-06 이시은 요청, 팀 확인 필요).

회원가입 첫 화면에서 이미 가입된 이메일을 바로 알려 주기 위한 API. backlog에 해당 스토리가 없어 US 번호 대신 기능 이름을 쓴다.
"""

PASSWORD = "example-password"


def _signup(client, email):
    return client.post("/auth/signup", json={
        "provider": "EMAIL", "email": email, "password": PASSWORD, "nickname": "확인용", "birthDate": "2010-03-14",
    })


def test_email_check_new_email_is_available(client):
    res = client.post("/auth/email-check", json={"email": "new-person@example.com"})

    assert res.status_code == 200
    assert res.json() == {"available": True}


def test_email_check_used_email_is_not_available_ignoring_case_and_spaces(client):
    assert _signup(client, "taken@example.com").status_code == 201

    res = client.post("/auth/email-check", json={"email": "  Taken@Example.com "})

    assert res.status_code == 200
    assert res.json() == {"available": False}


def test_email_check_invalid_format_is_400(client):
    res = client.post("/auth/email-check", json={"email": "not-an-email"})

    assert res.status_code == 400
    assert res.json()["code"] == "VALIDATION_FAILED"


def test_email_check_needs_no_token(client):
    res = client.post("/auth/email-check", json={"email": "anyone@example.com"})

    assert res.status_code == 200

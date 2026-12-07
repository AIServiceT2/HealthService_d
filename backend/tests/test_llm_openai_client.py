"""OpenAI 클라이언트 (LLM_PROVIDER=openai). 실제 호출 없이 httpx 가짜 전송으로 확인한다.

- 보내는 것: 허용 필드(payload)와 레벨별 지시문뿐 (backlog US-02 (LLM), 03 3-4)
- 실패는 LLMError / LLMRateLimited로 바뀌어 기존 재시도·기본 문구 흐름을 탄다 (backlog US-02 (실패·거절), 03 R5)
"""

import json

import httpx
import pytest

from app.modules.llm.client import (
    LLMError,
    LLMRateLimited,
    MockLLMClient,
    OpenAILLMClient,
    get_llm_client,
)

L3_PAYLOAD = {"skillName": "충격파 스톰프", "exerciseName": "스쿼트", "enemyName": None, "weaknessHit": False}


def _ok(text: str) -> dict:
    return {
        "status": "completed",
        "output": [
            {"type": "reasoning", "summary": []},
            {"type": "message", "role": "assistant", "content": [{"type": "output_text", "text": text}]},
        ],
    }


def _client(handler) -> OpenAILLMClient:
    return OpenAILLMClient(api_key="test-key", model="test-model", transport=httpx.MockTransport(handler))


def test_us02_openai_sends_only_payload_and_instructions():
    seen: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        return httpx.Response(200, json=_ok("충격파 스톰프! 당신의 일격이 적을 흔들었다."))

    text = _client(handler).generate("L3", L3_PAYLOAD)

    assert text == "충격파 스톰프! 당신의 일격이 적을 흔들었다."
    req = seen[0]
    assert req.url == "https://api.openai.com/v1/responses"
    assert req.headers["Authorization"] == "Bearer test-key"
    body = json.loads(req.content)
    assert set(body) == {"model", "instructions", "input", "max_output_tokens", "store"}
    assert body["model"] == "test-model"
    assert body["store"] is False
    assert json.loads(body["input"]) == L3_PAYLOAD


def test_us02_openai_rate_limit_is_llm_rate_limited():
    with pytest.raises(LLMRateLimited):
        _client(lambda r: httpx.Response(429, json={"error": {}})).generate("L3", L3_PAYLOAD)


@pytest.mark.parametrize("status", [400, 401, 500, 503])
def test_us02_openai_error_status_is_llm_error(status):
    with pytest.raises(LLMError) as e:
        _client(lambda r: httpx.Response(status, json={"error": {}})).generate("L3", L3_PAYLOAD)
    assert not isinstance(e.value, LLMRateLimited)


def test_us02_openai_timeout_is_llm_error():
    def handler(request):
        raise httpx.ReadTimeout("timeout", request=request)

    with pytest.raises(LLMError):
        _client(handler).generate("L3", L3_PAYLOAD)


@pytest.mark.parametrize("body", [{"output": []}, {"output": [{"type": "message", "content": []}]}, {}])
def test_us02_openai_empty_output_is_llm_error(body):
    with pytest.raises(LLMError):
        _client(lambda r: httpx.Response(200, json=body)).generate("L3", L3_PAYLOAD)


def test_us02_openai_unknown_level_is_llm_error_without_calling():
    def handler(request):
        raise AssertionError("호출되면 안 됨")

    with pytest.raises(LLMError):
        _client(handler).generate("L9", {})


def test_us02_get_llm_client_picks_provider(monkeypatch):
    monkeypatch.delenv("LLM_PROVIDER", raising=False)
    assert isinstance(get_llm_client(), MockLLMClient)

    monkeypatch.setenv("LLM_PROVIDER", "openai")
    monkeypatch.setenv("OPENAI_API_KEY", "test-key")
    monkeypatch.setenv("OPENAI_MODEL", "test-model")
    monkeypatch.setenv("OPENAI_TIMEOUT_SEC", "5")
    client = get_llm_client()
    assert isinstance(client, OpenAILLMClient)
    assert (client.model, client.timeout_sec) == ("test-model", 5.0)

    monkeypatch.delenv("OPENAI_API_KEY")
    with pytest.raises(RuntimeError):
        get_llm_client()

    monkeypatch.setenv("LLM_PROVIDER", "other")
    with pytest.raises(RuntimeError):
        get_llm_client()

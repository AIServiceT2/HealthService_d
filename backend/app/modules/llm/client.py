"""LLM 호출. 제공사·모델은 미정이다 (STACK.md 'LLM 연동', PRD 미정 표).

제공사를 정하기 전에는 모의 응답(MockLLMClient)으로 입력 통제·출력 검사·실패 경로를 개발한다
(STACK.md '제공사 확정 전 모의 응답과 기본 문구로 실패 경로를 개발한다'). 모의 응답은 실제 LLM 연동이
아니므로 '실제 LLM 사용 완료'로 기록하지 않는다.

2026-12-07: LLM_PROVIDER=openai로 OpenAI Responses API를 부를 수 있게 했다 (OpenAILLMClient).
호출할 수 있게 만든 것이고, 제공사 확정(연령 조건·입력 정책 검토)은 팀 결정으로 남는다.
키는 .env에만 두고 저장소에 넣지 않는다. 앱에는 키를 넣지 않는다 (LLM은 백엔드에서만 호출).
"""

import json
import os
from typing import Any, Protocol

import httpx

LLM_PROVIDER_ENV = "LLM_PROVIDER"
OPENAI_API_KEY_ENV = "OPENAI_API_KEY"
OPENAI_MODEL_ENV = "OPENAI_MODEL"
OPENAI_TIMEOUT_ENV = "OPENAI_TIMEOUT_SEC"
OPENAI_RESPONSES_URL = "https://api.openai.com/v1/responses"
# 노션 팀 논의의 후보 모델 (logs/daily/2026-11-10-성민규.md). 확정은 팀 결정 — OPENAI_MODEL로 바꾼다.
DEFAULT_OPENAI_MODEL = "gpt-6-luna"
DEFAULT_OPENAI_TIMEOUT_SEC = 10.0
# 출력 길이 상한(rules.MAX_OUTPUT_LENGTH 200자)보다 넉넉하게. 한국어 200자 ≈ 수백 토큰
OPENAI_MAX_OUTPUT_TOKENS = 400


class LLMError(Exception):
    """호출 실패 (시간 초과·제공사 오류 등). 기본 문구로 진행한다 (03 R5)."""


class LLMRateLimited(LLMError):
    """호출 한도 초과 (노션 API-049~051 429 RATE_LIMITED)."""


class LLMClient(Protocol):
    def generate(self, level: str, payload: dict[str, Any]) -> str:
        """level(L1~L4)과 허용된 입력(payload)만 받아 글 한 덩어리를 돌려준다."""
        ...


class MockLLMClient:
    """제공사 확정 전 모의 응답. 입력으로 정해진 문장을 만들고 숫자를 넣지 않는다."""

    def generate(self, level: str, payload: dict[str, Any]) -> str:
        if level == "L3":
            enemy = payload.get("enemyName") or "적"
            return f"{payload['skillName']}! 당신의 일격이 {enemy}에게 꽂혔다."
        if level == "L4":
            return "다음 세션에서는 내려갈 때 무릎이 발끝 방향을 따라가게 해 보세요."
        if level == "L1":
            return f"{payload['exerciseName']} 기록입니다. 렙 간격이 대체로 고르게 이어졌어요."
        if level == "L2":
            return "렙 사이 간격이 다른 구간보다 짧아요. 관절 선으로 동작을 확인해 주세요."
        raise LLMError(f"알 수 없는 level: {level}")


_COMMON_INSTRUCTIONS = (
    "너는 맨몸 운동 기록 앱 '전운시'의 문구 작성기다. 한국어로 한두 문장, 150자 이내로만 답한다. "
    "입력 JSON에 있는 정보만 쓰고, 없는 사실을 지어내지 않는다. 사람 이름·연락처·장소를 쓰지 않는다. "
    "따옴표·머리말·목록 없이 문장만 출력한다."
)

# 레벨별 지시문. 출력 검사(service.is_valid_*)는 그대로 거친다 — 지시문은 검사를 대신하지 않는다.
OPENAI_INSTRUCTIONS: dict[str, str] = {
    # L3 전투 서사: 숫자·다른 스킬명·아이템명 금지 (backlog US-05, 03 R10)
    "L3": _COMMON_INSTRUCTIONS
    + " 할 일: 플레이어의 운동이 전투 공격이 된 장면을 2인칭('당신')으로 짧고 박진감 있게 묘사한다. "
    "스킬 이름은 입력의 skillName을 그대로 한 번 쓴다. 숫자(아라비아 숫자·한글 수사 모두)를 쓰지 않는다. "
    "입력에 없는 다른 스킬 이름·아이템 이름을 쓰지 않는다. enemyName이 null이면 그냥 '적'이라고 부른다.",
    # L4 자세 교정: 진단·처방처럼 들리는 표현 금지 (backlog US-05 미확정 기준)
    "L4": _COMMON_INSTRUCTIONS
    + " 할 일: 입력의 운동 종류와 관절 각도 요약 통계를 보고 다음 세션에서 시도해 볼 자세 팁을 하나 준다. "
    "숫자를 쓰지 않는다. 질병·부상 진단이나 치료·처방처럼 들리는 말을 쓰지 않는다. 통증이 있으면 운동을 멈추라는 말은 써도 된다.",
    # L1 기록 요약: 확인자가 보는 참고 요약. 숫자 사용 가능 (service._any_text)
    "L1": _COMMON_INSTRUCTIONS
    + " 할 일: 확인자가 볼 운동 기록 참고 요약을 쓴다. 인정·미인정 렙 수와 렙 간격 통계를 사실대로 요약한다. "
    "승인·반려를 권하거나 판정하지 않는다.",
    # L2 이상치 설명: 규칙 검사 결과를 풀어 설명. 판정하지 않음 (backlog US-08)
    "L2": _COMMON_INSTRUCTIONS
    + " 할 일: 입력의 anomalyType(규칙 검사에서 찾은 이상 종류)과 repNos(해당 렙 번호)를 확인자가 이해하기 쉽게 설명한다. "
    "부정행위라고 단정하지 않고, 관절 선으로 확인해 달라고 안내한다.",
}


class OpenAILLMClient:
    """OpenAI Responses API(POST /v1/responses)를 httpx로 부른다. 새 패키지를 넣지 않으려고 SDK를 쓰지 않는다.

    보내는 것은 service.py가 만든 허용 필드(payload)와 레벨별 지시문뿐이다 (03 3-4, 제안서 Ⅳ-13).
    실패는 모두 LLMError(429는 LLMRateLimited)로 바꿔 기존 재시도·기본 문구 흐름을 탄다 (03 R5).
    """

    def __init__(
        self,
        api_key: str,
        model: str = DEFAULT_OPENAI_MODEL,
        timeout_sec: float = DEFAULT_OPENAI_TIMEOUT_SEC,
        transport: httpx.BaseTransport | None = None,
    ) -> None:
        self.api_key = api_key
        self.model = model
        self.timeout_sec = timeout_sec
        self._transport = transport  # 테스트에서 가짜 전송(httpx.MockTransport)을 끼운다

    def request_body(self, level: str, payload: dict[str, Any]) -> dict[str, Any]:
        instructions = OPENAI_INSTRUCTIONS.get(level)
        if instructions is None:
            raise LLMError(f"알 수 없는 level: {level}")
        return {
            "model": self.model,
            "instructions": instructions,
            "input": json.dumps(payload, ensure_ascii=False),
            "max_output_tokens": OPENAI_MAX_OUTPUT_TOKENS,
            "store": False,  # 입력을 OpenAI 쪽에 저장하지 않게 요청
        }

    def generate(self, level: str, payload: dict[str, Any]) -> str:
        body = self.request_body(level, payload)
        try:
            with httpx.Client(timeout=self.timeout_sec, transport=self._transport) as http:
                res = http.post(
                    OPENAI_RESPONSES_URL,
                    json=body,
                    headers={"Authorization": f"Bearer {self.api_key}"},
                )
        except httpx.HTTPError as e:  # 시간 초과·연결 실패
            raise LLMError(f"OpenAI 호출 실패: {type(e).__name__}") from e
        if res.status_code == 429:
            raise LLMRateLimited("OpenAI 호출 한도 초과")
        if res.status_code != 200:
            # 응답 본문에는 키가 없지만 길 수 있어 상태 코드만 남긴다
            raise LLMError(f"OpenAI 오류 응답: HTTP {res.status_code}")
        try:
            text = _output_text(res.json())
        except ValueError as e:
            raise LLMError("OpenAI 응답을 읽지 못함") from e
        if not text:
            raise LLMError("OpenAI 응답에 글이 없음")
        return text


def _output_text(data: dict[str, Any]) -> str:
    """Responses API 응답의 output[].content[] 중 output_text를 이어 붙인다."""
    parts: list[str] = []
    for item in data.get("output") or []:
        if item.get("type") != "message":
            continue
        for content in item.get("content") or []:
            if content.get("type") == "output_text" and isinstance(content.get("text"), str):
                parts.append(content["text"])
    return "".join(parts).strip()


def get_llm_client() -> LLMClient:
    """LLM_PROVIDER가 없거나 'mock'이면 모의 응답, 'openai'면 OpenAI. 그 밖의 값은 쓸 수 없다.

    openai 연결은 호출할 수 있게 만든 것이다. 제공사 확정(연령 조건·입력 정책 검토)은 팀 결정으로 남는다
    (STACK.md 'LLM 연동').
    """
    provider = os.environ.get(LLM_PROVIDER_ENV, "mock").strip().lower()
    if provider == "mock":
        return MockLLMClient()
    if provider == "openai":
        api_key = os.environ.get(OPENAI_API_KEY_ENV, "").strip()
        if not api_key:
            raise RuntimeError(f"{OPENAI_API_KEY_ENV}가 없습니다")
        model = os.environ.get(OPENAI_MODEL_ENV, "").strip() or DEFAULT_OPENAI_MODEL
        try:
            timeout = float(os.environ.get(OPENAI_TIMEOUT_ENV, "") or DEFAULT_OPENAI_TIMEOUT_SEC)
        except ValueError:
            timeout = DEFAULT_OPENAI_TIMEOUT_SEC
        return OpenAILLMClient(api_key=api_key, model=model, timeout_sec=timeout)
    raise RuntimeError(f"지원하지 않는 LLM 제공사입니다 ({LLM_PROVIDER_ENV}={provider})")

# 발표 전 자기 점검

- 작성일: 2026-12-08
- 팀명:

> 질문은 `demo-reviewer` 에이전트(`.claude/agents/demo-reviewer.md`)로 받았고, 다듬지 않고 옮겼다. **답·근거·자신 있나 칸은 사람이 직접 쓴다.**
> '질문 근거' 칸은 에이전트가 적은 근거(파일·위치)다. '근거' 칸은 답한 사람이 보고 답한 파일·화면을 적는 칸이다.
> 질문을 받은 시점에 `docs/RUNBOOK.md`가 없었다. 그래서 프롬프트 ③에서는 '알려진 제한사항' 대신 `STACK.md` '3. 결정과 다르게 된 것' 표, `API.md` '노션 명세와 구현이 다른 곳' 표, `backlog.md` '미완료' 줄을 읽혔다.

## 1. 팀 질문

### ① 발표 내용 (`docs/demo/demo-scenario.md`·`README.md` 기준)

| # | 질문 | 질문 근거 | 우리 답 (2~3문장) | 근거 | 자신 있나 |
| --- | --- | --- | --- | --- | --- |
| 1 | 영상의 전투 보상 화면에는 "AI 판정 확신도 92%"가 나오고, 이 값이 자동 승인 기준 90%를 넘어 바로 승인됐습니다. 그런데 MoveNet 전용 확신도 보정은 원시값 0.75를 0.90으로 끌어올리도록 되어 있고, 주석에는 이 보정 점이 "실측 근거 없는 [가정]"이라고 적혀 있습니다. 이 보정이 없었다면 같은 스쿼트 10회는 어떤 상태로 끝났을까요? 92%라는 숫자가 무엇을 뜻한다고 청중에게 설명하시겠습니까? | `docs/demo/demo-scenario.md` 2절 16번 행, `ai/config/catalog/cat_2026-12-07d.yaml` 3~6·311행, `ai/tools/calibrate_confidence.py` 1~13행 | | | 네 / 애매함 / 못 하겠음 |
| 2 | 시연 13번의 손 들기(무작위 동작 확인)는 앱 카메라가 서버와 같은 규칙으로 판단한다고 되어 있습니다. 10초가 지나면 '건너뛰기 (자동 승인 안 됨)'만 남습니다. 이 확인 결과를 앱이 판단해서 서버에 보낸다면, 수정된 앱이 "통과"만 보내는 경우를 서버는 어떤 데이터로 가려낼 수 있습니까? 렙 수는 좌표로 다시 세는데, 손 들기에는 같은 방식을 적용했는지 어떻게 설명하시겠습니까? | `docs/demo/demo-scenario.md` 2절 13번 행·3절 두 번째 항목, `mobile/app/workout/camera.tsx` 10~14행, `backend/app/modules/workout_session/service.py` 77·181행 | | | 네 / 애매함 / 못 하겠음 |
| 3 | 영상 15번에서는 제출 직후 `SUBMITTED → PREPARED → APPROVED → REWARDED`가 몇 초 만에 이어집니다. API.md에는 `/internal` API(031 → 033 → 041)를 "언제 어떤 순서로 부를지"가 아직 정하지 않은 것으로, "지금은 부르는 곳이 없음"으로 적혀 있습니다. 시연에서 이 전이를 연달아 일으킨 것은 어느 계층의 어떤 코드입니까? 중간 단계(예: 지급)에서 실패하면 사용자는 화면에서 무엇을 보게 됩니까? | `docs/demo/demo-scenario.md` 2절 15번 행, `docs/API.md` '아직 정하지 않은 것' 표 2행, `README.md` 7행 | | | 네 / 애매함 / 못 하겠음 |
| 4 | 시연 영상은 Mac Chrome 웹 버전과 MacBook 카메라, TensorFlow.js MoveNet으로 녹화했습니다. 실제 서비스인 Android APK는 VisionCamera + fast-tflite MoveNet이고, 폰에서 설치·실행한 기록은 없습니다. 영상에 나온 결과(10회 인정·2회 미인정, 92%, 자동 승인) 중 폰에서도 똑같이 나온다고 말할 수 있는 것과 그렇지 않은 것을 어떤 기준으로 나누시겠습니까? 서버 재계산이 그 차이를 얼마나 메워 준다고 보십니까? | `docs/demo/demo-scenario.md` 1절 '앱'·'카메라' 행·4절 첫 행, `README.md` 14·21행, `mobile/app/workout/camera.tsx` 10~11행 | | | 네 / 애매함 / 못 하겠음 |
| 5 | MVP 범위 문서는 첫 데모에서 "지급 요청을 두 번 보내도 한 번만 반영됨"과 "LLM을 꺼도 기본 문구로 `PREPARED`까지 감"을 함께 확인하겠다고 정했습니다. 시연 시나리오 4절은 둘 다 영상에 없고 서버 테스트로만 확인했다고 적었습니다. 또 결과 카드의 전투 이야기·교정 코멘트가 모의 응답인지 실제 LLM인지 이 녹화로는 확인하지 않았다고 했습니다. 발표 자리에서 이 두 가지를 심사자가 직접 볼 수 있게 하려면 무엇을 어떤 순서로 보여 주시겠습니까? | `docs/decisions/mvp-scope.md` '첫 데모(3주차)에서 보여줄 것' 마지막 단락, `docs/demo/demo-scenario.md` 4절 3·4행, `README.md` 89행 | | | 네 / 애매함 / 못 하겠음 |

### ② 인수 조건과 테스트 (`backlog.md`·테스트 코드 기준)

> 에이전트 메모: backlog에서 체크된 조건의 근거 테스트는 이름 기준으로 전부 `backend/tests/`에 있었다. 그래서 질문은 "테스트가 인수 조건 문장을 실제로 증명하는가"에 맞췄다.

| # | 질문 | 질문 근거 | 우리 답 (2~3문장) | 근거 | 자신 있나 |
| --- | --- | --- | --- | --- | --- |
| 6 | 도메인 테스트 대부분에서 "서버 재계산"은 앱이 보낸 `reps[].counted`를 더하고, 앱이 보낸 `aiConfidence`를 그대로 돌려주는 가짜 함수로 바뀌어 있습니다. 이 상태에서 US-01의 "인정 렙 수를 늘리는 요청은 거부된다"(서버 부분)와 US-03의 자동 승인 조건이 확인됐다고 말할 수 있는 근거는 무엇입니까? 앱이 `counted` 플래그와 `clientRepCount`를 함께 부풀려 보내면 어느 테스트가 그것을 잡습니까? | `backend/tests/conftest.py` 52~60·64행, `backend/tests/submission_helpers.py` 28~41행, `backend/tests/test_api026_session_submit.py` 95~102행, `backend/tests/test_ai_recount.py` | | | 네 / 애매함 / 못 하겠음 |
| 7 | US-03 (권한)과 US-04 (권한)의 근거는 둘 다 "플레이어 Bearer 토큰으로 `/internal/...`을 부르면 401"입니다. 그런데 API.md는 "API-033 자동 승인이 앱이 보낸 확신도를 그대로 믿는다"고 적고 있습니다. 내부 API를 막는 것과 "플레이어가 확신도 값을 직접 바꿀 수 없다"는 조건은 어떻게 다릅니까? US-04 (권한)는 `[x]`인데 US-03 (권한)은 `[ ]`로 나눈 판단 기준은 무엇입니까? | `backend/tests/test_api033_auto_approval.py` 83~90행, `backend/tests/test_us04_grant.py` 159~168행, `docs/API.md` API-026 확신도 행, `docs/requirements/backlog.md` US-03·US-04 (권한) | | | 네 / 애매함 / 못 하겠음 |
| 8 | backlog는 US-05 (LLM) 두 조건을 "다시 만드는 경우의 테스트는 없음"이라며 미완료로 둡니다. 그런데 `test_us02_api049_rate_limit_saves_fallback_and_returns_429`는 기본 문구가 저장된 건을 다시 호출해 새 서사로 덮어씁니다. 반면 `test_us02_api049_existing_narrative_is_not_regenerated`는 저장된 서사를 다시 만들지 않는다고 확인합니다. 팀이 말하는 "다시 만들기"는 이 중 어떤 경로입니까? 덮어쓰는 경로에서 보상 수치가 그대로이고 입력 필드가 허용 범위 안이라는 것은 어디서 확인합니까? | `backend/tests/test_api049_llm_narrative.py` 79~91·94~103행, `docs/requirements/backlog.md` US-05 (LLM) '미완료' 설명 | | | 네 / 애매함 / 못 하겠음 |
| 9 | US-06의 "(취소·반려 스토리) 취소된 건에는 이후 지급과 리플레이가 생기지 않는다"는 `[x]`입니다. 근거인 `test_us04_not_approved_is_409`는 취소 API가 아니라 DB에 `status = "CANCELED"`를 직접 넣어 만든 건입니다. 리플레이 테스트는 취소 요청 응답 코드를 확인하지 않습니다. 실제 취소 API를 거친 건이 자동 진행(스냅샷 → 자동 승인 → 지급)과 경합할 때 지급이 0건임을 끝까지 보여 주는 테스트는 어느 것입니까? | `backend/tests/test_us04_grant.py` 111~123행, `backend/tests/test_us05_replay.py` 141~156행, `backend/tests/test_us04_auto_progress.py` 105행, `docs/requirements/backlog.md` US-06 마지막 조건 | | | 네 / 애매함 / 못 하겠음 |
| 10 | US-02 (LLM) "허용 필드만 보낸다"의 근거는 `FakeLLM`이 받은 payload 비교입니다. 저장소에는 이미 OpenAI 클라이언트(`LLM_PROVIDER=openai`)와 그 테스트가 있습니다. 실제 요청에 함께 나가는 `instructions`(레벨별 지시문)에 무엇이 들어가는지는 어디서 확인합니까? STACK.md는 제공사 미정이고, 10~20대 대상 연령 조건 검토 전이며, "모의 응답을 실제 연동 완료로 기록하지 않는다"고 적고 있습니다. 이 상태에서 OpenAI 경로를 코드에 넣은 판단과 LLM 경계 검증의 범위를 어떻게 설명하시겠습니까? | `backend/tests/test_llm_openai_client.py` 37~54행, `backend/tests/test_api049_llm_narrative.py` 31~40행, `docs/STACK.md` 'LLM 연동'·'3.' 표 LLM 행 | | | 네 / 애매함 / 못 하겠음 |

### ③ 못 한 것 (제한사항 기록 ↔ 발표 자료)

| # | 질문 | 질문 근거 | 우리 답 (2~3문장) | 근거 | 자신 있나 |
| --- | --- | --- | --- | --- | --- |
| 11 | 시연 15번 단계에서는 제출 뒤 `SUBMITTED → PREPARED → APPROVED → REWARDED`가 몇 초 만에 저절로 이어집니다. 그런데 API.md에는 아직 "/internal API를 부르는 곳이 없음"이라고 적혀 있습니다. 실제로 이 흐름을 이어 주는 자동 진행 코드는 환경 변수 `SUBMISSION_AUTO_PROGRESS`를 켜야 돌고, 기본값은 꺼짐입니다. 시연 서버에서 이 값이 어떤 상태였고 그것을 무엇으로 확인했습니까? 서버가 진행 도중 재시작되면 앱이 3초마다 조회해야 다시 진행된다고 하는데, 앱을 닫은 사용자의 건은 어떤 상태로 남습니까? | `docs/demo/demo-scenario.md` 2절 15번(39행), `docs/API.md` 224행, `backend/app/modules/submission/progress.py` 6~7·16~17·44~45행 | | | 네 / 애매함 / 못 하겠음 |
| 12 | 녹화된 유일한 시연은 Mac Chrome의 웹 버전(`react-native-web`)과 tfjs MoveNet으로 찍었습니다. 시연 문서도 "폰 시연은 확인 필요"라고 적었습니다. 그런데 STACK.md 3번 표는 두 가지를 말합니다. 하나는 "VisionCamera·fast-tflite가 앱에 둘 다 설치되지 않음, 렙 판정은 개발용 입력 버튼과 가짜 좌표로 대신함"이고, 다른 하나는 "웹은 만들지 않음"과 다르게 된 점입니다. 반면 `mobile/package.json`에는 VisionCamera 5.2.5와 fast-tflite 3.0.1, tfjs가 모두 들어 있습니다. 세 기록 중 어느 것이 지금 상태입니까? 웹 영상에서 보인 렙 판정·미인정 표시 가운데 Android APK에서도 같다고 말할 수 있는 부분과 말할 수 없는 부분은 무엇입니까? | `docs/demo/demo-scenario.md` 1절 12·14행·4절 60행, `docs/STACK.md` 22·259·261행, `mobile/package.json` 13~15·33·40~42행 | | | 네 / 애매함 / 못 하겠음 |
| 13 | 시연 4~8번 단계(성별, 질문 3개 설문, 추천 길드 목록, 출석 체크 팝업)는 backlog US-01~08과 mvp-scope '첫 데모에서 보여줄 것' 어디에도 나오지 않습니다. CLAUDE.md는 "범위에 없는 동작은 만들지 않고 질문으로 남긴다"고 정했습니다. 이 화면들은 어느 기능 ID·스토리·결정 기록에 따라 만들어졌습니까? 이 화면에 든 시간은 미완료로 남은 화면 확인 조건(US-01 미인정 표시, US-05 스킵 등)과 비교해 어떻게 우선순위를 정했습니까? | `docs/demo/demo-scenario.md` 2절 4·5·7·8번(28~32행), `docs/requirements/backlog.md`('출석'·'설문'·'성별' 검색 0건), `docs/decisions/mvp-scope.md` '첫 데모에서 보여줄 것', `CLAUDE.md` 팀 규칙 | | | 네 / 애매함 / 못 하겠음 |
| 14 | (발표에서 빠진 제한사항) 시연 16번 화면은 "경험치 +50, 아이템 24시간 잠김"을 보여 줍니다. 하지만 backlog US-04에는 "능력치 경험치는 아직 구현되지 않음", "위력·방어 계산 반영 여부는 확인 못 함"이 미완료로 남아 있고, 시연 문서 4절 '아직 확인하지 않은 것'에는 이 내용이 없습니다. 24시간 보호 기간이 끝난 뒤 이 보상이 캐릭터 전투력에 어떤 경로로 반영된다고 설명하시겠습니까? | `docs/demo/demo-scenario.md` 2절 16번(40행)·4절, `docs/requirements/backlog.md` 124·126행 | | | 네 / 애매함 / 못 하겠음 |
| 15 | (발표에서 빠진 제한사항) 시연 서버 `api.junggeonu.xyz`는 STACK.md에 적힌 배포안(Render Free + Neon Free)과 다릅니다. STACK 3번 표는 "배포 설정 파일·배포 기록 없음"이라고 적었고, 2번 표는 길드 채팅 WebSocket이 "실제 서버에서는 404(테스트는 통과)"라고 적었습니다. 시연 문서에는 이 서버를 어디에 어떻게 띄웠는지가 없습니다. 테스트가 통과한 기능이 배포 서버에서는 동작하지 않을 수 있다는 점을 시연 결과의 신뢰도와 연결해 어떻게 설명하시겠습니까? | `docs/demo/demo-scenario.md` 1절 13행, `docs/STACK.md` 250·263행 | | | 네 / 애매함 / 못 하겠음 |

### 이전에 받은 질문 (발표 자료가 생기기 전, 참고용)

> 발표 자료(`demo-scenario.md`)가 생기기 전에 README·PRD·mvp-scope로 받은 질문이다. 위 1~15번과 겹치는 것이 있다. 팀이 필요 없다고 보면 지워도 된다.

#### ① 발표 내용 (README·PRD·mvp-scope 기준)

| # | 질문 | 질문 근거 | 우리 답 (2~3문장) | 근거 | 자신 있나 |
| --- | --- | --- | --- | --- | --- |
| 이전-1 | 자동 승인 기준 0.90은 PRD에서 아직 "미확정"이고, 확정 조건은 "첫 데모 전 자세 인식 모델 테스트 후"로 적혀 있습니다. 그런데 코드에는 0.90이 상수로 들어가 있습니다. 이 값을 정한 근거는 무엇입니까? 기준을 0.85나 0.95로 바꾸면 자동 승인되는 건과 사람 확인으로 넘어가는 건의 비율은 어떻게 달라진다고 봅니까? | `docs/PRD.md` 25·28·213행, `backend/app/modules/review/rules.py` 4행 `AUTO_APPROVAL_THRESHOLD = 0.90` | | | 네 / 애매함 / 못 하겠음 |
| 이전-2 | 확신도를 어디서 계산하는지 문서와 코드가 다르게 말합니다. PRD는 "앱이 보낸 `aiConfidence`를 그대로 저장 (임시)"라고 하고, 카메라 화면 주석은 앱 값은 참고값이고 서버가 좌표로 다시 계산한다고 합니다. 데모에서 보여 줄 확신도는 실제로 어느 쪽 값입니까? 서버가 다시 계산한 확신도는 어떤 데이터로 보정되었습니까? | `docs/PRD.md` 214행, `mobile/app/workout/camera.tsx` 머리 주석 14행, `backend/app/modules/submission/ai_recount.py` `_Result.ai_confidence`, `ai/tools/calibrate_confidence.py` 4·10·113행 | | | 네 / 애매함 / 못 하겠음 |
| 이전-3 | README에는 APK를 실제 폰에 설치해 실행한 기록이 아직 없다고 적혀 있습니다(`확인 필요`). 데모에서 핵심인 "기기 안 모델이 한 개씩 세고 인정 여부를 바로 보여 줌"은 어떤 기기에서 확인할 계획입니까? 노트북 웹(TensorFlow.js)과 폰(TFLite)은 모델 실행 방식이 다른데, 두 환경에서 같은 30회가 같게 세어진다는 것은 어떻게 확인합니까? | `README.md` 14·189–193행, `mobile/app/workout/camera.tsx` 10–12행, `docs/decisions/mvp-scope.md` 42행 | | | 네 / 애매함 / 못 하겠음 |
| 이전-4 | MVP 문서는 "스쿼트 1종의 인식 정확도를 먼저 확보함"이라며 다른 운동을 제외했습니다. 그런데 카메라 화면 주석에는 2026-12-07에 운동을 15종으로 넓혔고, 스쿼트 말고는 앱 안 판정 규칙이 없다고 적혀 있습니다. 스쿼트 정확도는 무엇을 기준으로 "확보됐다"고 판단했습니까? 범위 결정 문서를 고치지 않고 운동을 넓힌 것은 데모 범위에 어떤 영향을 줍니까? | `docs/decisions/mvp-scope.md` 23·67행, `mobile/app/workout/camera.tsx` 15–18행 | | | 네 / 애매함 / 못 하겠음 |
| 이전-5 | 데모에서 "지급 요청을 두 번 보내도 한 번만 반영됨"을 보여 주기로 했습니다. 지급은 같은 `Idempotency-Key`로 막는데, 이 키 컬럼은 ERD에 없는 "추가·팀 확인 필요" 항목입니다. 사용자가 앱을 다시 켜서 다른 키로 같은 건을 요청하면 어떻게 됩니까? 이 한 번만 반영된다는 보장은 어느 계층(앱·API·DB 제약)에서 책임집니까? | `docs/decisions/mvp-scope.md` 50행, `backend/app/modules/reward/models.py` 4·31행, `backend/app/modules/reward/service.py` 35·75–78행 | | | 네 / 애매함 / 못 하겠음 |

#### ② 인수 조건과 테스트 (backlog·테스트 코드 기준)

| # | 질문 | 질문 근거 | 우리 답 (2~3문장) | 근거 | 자신 있나 |
| --- | --- | --- | --- | --- | --- |
| 이전-6 | 백로그에서 체크를 풀어 둔 화면 조건 중 몇 개는 mobile 테스트에 같은 내용의 테스트가 이미 있습니다. "미인정" 판정, 확신도 미만일 때 확인 요청 버튼, APPROVED 건에서 버튼 숨김, 리플레이 30초 제한이 그렇습니다. 그런데 백로그에는 이 테스트들이 근거로 적혀 있지 않습니다. 팀은 백로그 체크 기준을 backend pytest로만 잡았는데, 그 이유는 무엇이고 mobile 단위 테스트는 "폰에서 확인"과 비교해 어느 정도의 증거로 보나요? | `docs/requirements/backlog.md` 5~6·33~34·96~97·156~157·227~228행, `mobile/tests/squatCounter.test.ts` 61·72행, `mobile/tests/game.test.ts` 17·23·59행 | | | 네 / 애매함 / 못 하겠음 |
| 이전-7 | US-04 (권한) 조건이 체크된 근거는 `test_us04_player_cannot_grant`입니다. 이 테스트는 플레이어 토큰으로 `/internal/.../grant`를 부르면 403이 아니라 401이 온다고 단언합니다. "다른 사용자는 남의 지급 내역을 볼 수 없다"는 부분은 `/me/rewards` 목록 정렬 테스트로 갈음했습니다. 사용자 B가 A의 지급 내역에 접근하는 경우를 실제로 막는다는 것은 어느 테스트에서 확인되나요? | `docs/requirements/backlog.md` 133~134행, `backend/tests/test_us04_grant.py` 159~168행, `backend/tests/test_us04_my_rewards.py` 23~95행 | | | 네 / 애매함 / 못 하겠음 |
| 이전-8 | US-02 (LLM) 조건에는 "같은 제출건에서 LLM 출력이 달라져도 보상 수치는 같다"가 들어 있습니다. 그런데 근거 테스트 두 개 중 하나는 LLM이 실패해 기본 문구로 돌아가는 경우만 봅니다. 다른 하나는 LLM을 부르지 않고 `ai_story`를 DB에 직접 써 넣습니다. LLM이 서로 다른 정상 출력을 냈을 때 수치가 그대로라는 것은 어떻게 보장된다고 설명하겠습니까? | `docs/requirements/backlog.md` 68~69행, `backend/tests/test_api049_llm_narrative.py` 66~76행, `backend/tests/test_us05_result.py` 43~56행 | | | 네 / 애매함 / 못 하겠음 |
| 이전-9 | US-08의 "AI 판정이나 `ai_flags`만으로는 반려되지 않는다" 조건은 US-07 LLM 표시 테스트 하나로 체크됐습니다. 이 테스트는 TEMPO_TOO_FAST 이상 징후 1건이 있을 때 상태가 PENDING_REVIEW로 남는지만 봅니다. 확신도가 아주 낮거나 이상 징후가 많은 건도 자동으로 REJECTED가 되지 않는다는 것은 어디서 확인했나요? 그리고 이 테스트가 US-08 조건을 대표한다고 본 근거는 무엇인가요? | `docs/requirements/backlog.md` 264~265행, `backend/tests/test_api051_llm_review_summary.py` 100~116행 | | | 네 / 애매함 / 못 하겠음 |
| 이전-10 | L3 요청 필드 검사 테스트는 `enemyName: None`, `weaknessHit: False`인 경우 하나만 확인합니다. US-05의 "다른 스킬명·아이템명 검사"와 "다시 만드는 요청의 입력" 조건도 테스트가 없어 미완료로 남아 있습니다. 실제 적 이름이 있거나 약점을 맞힌 경우, 또는 다시 만들기를 요청한 경우에 금지 항목(수치·닉네임·좌표)이 섞이지 않는다는 것을 지금 발표에서 어떤 근거로 주장할 수 있나요? | `backend/tests/test_api049_llm_narrative.py` 31~40행, `docs/requirements/backlog.md` 70~71·162~163·168~169행 | | | 네 / 애매함 / 못 하겠음 |

#### ③ 못 한 것 (제한사항 기록 ↔ 발표 내용)

| # | 질문 | 질문 근거 | 우리 답 (2~3문장) | 근거 | 자신 있나 |
| --- | --- | --- | --- | --- | --- |
| 이전-11 | 첫 데모는 확신도가 90% 이상이라 바로 승인되는 흐름을 보여 줍니다. 그런데 승인 판단에 쓰는 확신도가 앱이 보낸 값인지 서버가 좌표로 다시 계산한 값인지 문서마다 다르게 적혀 있습니다. 발표 시점에 실제로 어느 값이 자동 승인을 결정하고, 그것을 무엇으로 확인했습니까? | `docs/API.md` '노션 명세와 구현이 다른 곳' API-026 행, `mobile/app/workout/camera.tsx` 머리 주석, `docs/requirements/backlog.md` 103행, `docs/decisions/mvp-scope.md` '첫 데모에서 보여줄 것' 6번 | | | 네 / 애매함 / 못 하겠음 |
| 이전-12 | 데모 2번 단계는 "기기 안의 모델이 한 개씩 센다"이고, README는 APK에 카메라·자세 인식 라이브러리와 MoveNet이 들어 있다고 합니다. 그런데 STACK.md는 둘 다 설치되지 않았고 렙 판정을 '개발용 입력' 버튼과 가짜 좌표로 대신한다고 적고 있고, 실제 폰에서 설치하거나 실행한 기록도 없습니다. 심사 자리에서 실시간 카운트가 폰에서 동작한다는 것을 어떤 근거로 보여 줄 수 있습니까? | `docs/STACK.md` '3. 결정과 다르게 된 것' 259·260행, `README.md` 14·44행, `mobile/package.json` 33·40행, `docs/decisions/mvp-scope.md` '첫 데모에서 보여줄 것' 2번 | | | 네 / 애매함 / 못 하겠음 |
| 이전-13 | 데모 4·8번 단계는 LLM이 서사와 교정 코멘트를 만든다고 보여 줍니다. 하지만 구현은 `LLM_PROVIDER=mock` 모의 응답이고 제공사·모델도 정해지지 않았습니다. 화면에 나오는 문장 중 무엇이 미리 정해 둔 것이고 무엇이 실제 생성된 것인지 청중에게 어떻게 구분해서 설명할 계획입니까? | `docs/API.md` API-049~051 행, `docs/STACK.md` 264행, `README.md` 82행, `docs/decisions/mvp-scope.md` 4·8번·50행 | | | 네 / 애매함 / 못 하겠음 |
| 이전-14 | README 소개에는 "AI가 애매하다고 본 기록만 지인·길드장에게 확인을 요청"한다고 적혀 있습니다. 하지만 지인 목록 API는 501이고, 사람 확인·반려 경로는 첫 데모에서 빠집니다. 데모 중 확신도가 90% 미만으로 나오면 그 제출건은 어떤 상태로 남게 되고, 이것을 발표에서 제한사항으로 어떻게 밝힐 계획입니까? | `README.md` 7행, `docs/API.md` API-017 행, `docs/decisions/mvp-scope.md` 15·16·51행, `docs/requirements/backlog.md` 97행 | | | 네 / 애매함 / 못 하겠음 |
| 이전-15 | README는 시연용 APK가 `https://api.junggeonu.xyz` 서버에 붙는다고 합니다. 그런데 STACK.md는 Render·Neon 배포 설정과 배포 기록이 없다고 적고 있습니다. 또 "영상은 기기 밖으로 나가지 않는다"를 확인하는 테스트도, 화면(폰) 확인도 없습니다. 발표에서 어떤 환경에서 무엇을 확인했고 무엇을 확인하지 않았는지 어떻게 나누어 말할 생각입니까? | `README.md` 13행, `docs/STACK.md` 263행, `docs/requirements/backlog.md` 28·34·157·161행, `docs/decisions/mvp-scope.md` '첫 데모에서 보여줄 것' 2번 | | | 네 / 애매함 / 못 하겠음 |


## 2. 개인 질문

> 각자 3단계 프롬프트로 받아 채운다. 아래 두 질문은 위에서 안 나왔으면 직접 넣는다: "방금 본 화면이 **어느 파일**에서 처리되나요?", "본인이 쓴 테스트 하나가 **어떤 잘못된 구현**을 잡아내나요?"

### [이름]
| # | 질문 | 내 답 | 근거 | 자신 있나 |
| --- | --- | --- | --- | --- |
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |

(팀원 수만큼 반복)

## 3. 못 답한 것 분류

| 질문 | 분류 | 처리 |
| --- | --- | --- |
| | 지금 찾으면 됨 / 보완 가능 / 못 고침 | |

## 4. 발표에서 먼저 말할 것

(위에서 '못 고침'으로 분류한 것)
-

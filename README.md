# 전운시

**전**지적 **운**동 **시**점 — 운동이 전투가 되는 인증형 RPG

> **한 줄 소개:** 맨몸 운동을 꾸준히 하려는 10~20대가 폰 카메라 자세 인식으로 운동 중 바로 피드백을 받고, AI가 판정한 운동 기록을 캐릭터 성장과 전투 리플레이로 이어 가는 모바일 앱 (출처: [PRD](docs/PRD.md) 1절)

폰 카메라 앞에서 스쿼트를 하면 기기 안의 자세 인식 모델이 한 개씩 세고, 서버가 같은 기준으로 다시 계산해 AI 확신도가 기준 이상이면 바로 승인합니다. 보상은 한 번만 반영되고, 한 횟수만큼 캐릭터가 공격하는 리플레이를 봅니다. AI가 애매하다고 본 기록만 지인·길드장에게 확인을 요청합니다. 영상은 기기 밖으로 보내지 않습니다 (출처: [PRD](docs/PRD.md) 2절, [mvp-scope.md](docs/decisions/mvp-scope.md)).

### 🎬 시연 영상

**[▶️ 시연 영상 보기 (3분 15초)](docs/demo/jeonunsi-demo-video.mp4)** · [시연 순서 정리](docs/demo/demo-scenario.md)

- 회원가입 → 출석 → 스쿼트 10회(카메라가 세고 카운트 음성) → AI 자동 승인 → 리플레이 → 결과 카드까지 한 번에 보여 줍니다. 앱 소리가 들어 있습니다.
- 2026-12-08 Mac Chrome의 웹 버전으로 녹화했습니다 (실제 서비스는 Android 앱). 자세한 환경은 [demo-scenario.md](docs/demo/demo-scenario.md) 1절.

### 📱 Android 앱 받기 (APK)

**[⬇️ 전운시 APK 다운로드](https://expo.dev/artifacts/eas/xj9QwUEi7tG9wyzmOFQUr_J79k_wSGjC7zbCvjO80cE.apk)** — 폰에서 링크를 열어 받고, 파일을 열어 설치합니다 ("출처를 알 수 없는 앱" 설치 허용 필요).

- 2026-12-08 EAS Build(`preview` 프로필)로 만든 시연용 APK. 서버 `https://api.junggeonu.xyz`에 붙습니다. 안드로이드 전용이며 아이폰은 설치할 수 없습니다.
- APK 안에 카메라·자세 인식 라이브러리와 MoveNet 모델이 들어 있는 것은 확인했지만, **실제 폰에서 설치·실행한 기록은 아직 없습니다** (`확인 필요`). 새로 빌드하는 방법은 [4. 앱](#4-앱-mobile).

목차: [이 저장소 읽는 법](#이-저장소-읽는-법) · [필요한 것](#필요한-것) · [빠른 실행](#빠른-실행) · [문서 지도](#문서-지도) · [팀](#팀) · [작업 규칙](#작업-규칙)

---

## 이 저장소 읽는 법

### 폴더 구조

| 폴더 | 무엇이 있나 | 처음 볼 파일 |
| --- | --- | --- |
| `mobile/` | 앱 (React Native + Expo, TypeScript, expo-router). 화면은 `app/`의 기능별 폴더(`(auth)`·`onboarding`·`home`·`guild`·`workout`·`submission`, 디자인 시스템 확인용 `dev/`), 공용 코드는 `src/`, 테스트는 `tests/` (2026-12-01 PR #194로 새 디자인 화면을 기능별로 합침) | `mobile/package.json` |
| `backend/` | 서버 (FastAPI + SQLAlchemy). 기능별 폴더 `app/modules/<기능>/`에 `router.py`·`service.py`·`models.py`·`schemas.py`, 테스트는 `tests/` | `backend/app/main.py` |
| `ai/` | AI 렙 판정 엔진 `rep_engine` + 내부 API(`service/`) + 개발 도구(`tools/`). 서버가 렙 수·확신도를 다시 계산할 때 부름 | [ai/README.md](ai/README.md) |
| `docs/` | 요구사항·결정·설계 문서. 아래 [문서 지도](#문서-지도) 참고 | [docs/PRD.md](docs/PRD.md) |
| `tools/voice-clone/` | 음성 안내 멘트(API-071) 파일을 만드는 목소리 복제 도구 (GPT-SoVITS, 개발 중 로컬 Mac에서 한 번만 돌림). 녹음 원본·학습 결과는 저장소에 올리지 않음 | [tools/voice-clone/README.md](tools/voice-clone/README.md) |
| `frontend/design/` | 화면 시안 HTML (브라우저로 열어 봄, 팀 검토 전 제안) | `screens-draft.html` |
| `logs/` | 개인 회고(`pre-GitHub아이디.md`), 매일 작업 기록(`daily/YYYY-MM-DD-이름.md`) | — |
| `.github/` | 이슈·PR 양식, CI(`backend-ci.yml`, `ai-ci.yml`) | — |
| `.claude/`, `CLAUDE.md`, `.mcp.json` | Claude Code 팀 지침·권한·서브에이전트·MCP 설정 | [CLAUDE.md](CLAUDE.md) |
| `docker-compose.yml` | 로컬 PostgreSQL(개발 `db`, 테스트 `db-test`)과 AI 내부 API(`ai`) | — |

### 처음 받은 사람이 읽는 순서

1. 이 README의 [필요한 것](#필요한-것) → [빠른 실행](#빠른-실행)으로 테스트까지 돌려 본다
2. [docs/PRD.md](docs/PRD.md) — 무엇을 왜 만드는지, 첫 데모 흐름(2절), 미정 표
3. [docs/requirements/backlog.md](docs/requirements/backlog.md) — 스토리 US-01~08과 인수 조건, 어느 조건이 어떤 테스트로 확인됐는지(`[x]`)
4. [docs/STACK.md](docs/STACK.md) → [docs/API.md](docs/API.md) → [docs/DATA-MODEL.md](docs/DATA-MODEL.md) — 기술 선택, 화면·서버 약속, 테이블·상태값
5. 작업 전 [docs/team/working-agreement.md](docs/team/working-agreement.md)와 [CLAUDE.md](CLAUDE.md) 팀 규칙

### 문서 표기 약속

| 표기 | 뜻 |
| --- | --- |
| `확인 필요`, `미정` | 아직 실제로 돌려 보지 않았거나 팀이 정하지 않은 것. 지어서 채우지 않는다 |
| `[제안]`, `[제안·팀 확인 필요]` | 작성자·Claude가 제안했지만 팀 합의 전 |
| `[사실]` · `[추정]` · `[가정]` | 조사 내용의 근거 수준 ([docs/domain/README.md](docs/domain/README.md) 태그 규칙) |
| `(출처: 03 3-2)` | 그 문장의 근거 파일·절. `03`은 [docs/domain/03-rules-states-llm.md](docs/domain/03-rules-states-llm.md) |
| `US-xx` / `F-xx` / `API-xxx` / `D-xx` | 스토리(backlog) / 기능(제안서 Ⅳ-11) / API(노션 명세, [API.md](docs/API.md)) / 결정(고객 미팅은 `client-meeting-N.md`, AI 엔진은 [ai/docs/DECISIONS.md](ai/docs/DECISIONS.md)) |
| `SUBMITTED → PREPARED → APPROVED → REWARDED` | 운동 제출건 상태. 이름은 [DATA-MODEL.md](docs/DATA-MODEL.md) '상태값'과 같게 쓴다 |

---

## 필요한 것

| 도구 | 버전 | 어디에 쓰나 | 비고 |
| --- | --- | --- | --- |
| Git | — | 저장소 받기 | |
| Docker (Docker Desktop) | — | PostgreSQL 18 (`db`·`db-test`), AI 내부 API(`ai`) | 테스트도 SQLite가 아니라 실제 PostgreSQL로 돌린다 (STACK.md) |
| Python | **3.11 이상** | `backend/`, `ai/` | SQLAlchemy 2.1이 3.11 이상 필요. CI도 3.11 (`.github/workflows/`) |
| Node.js + npm | `확인 필요` | `mobile/` | Expo SDK 58의 Node 최소 버전은 아직 확인하지 않음 (STACK.md '확인할 것') |
| Android Studio (Android SDK) + Android 폰 | — | 앱을 폰에서 실행(개발 빌드) | 앱 실행은 아직 `확인 필요` (아래 [앱](#4-앱-mobile)) |

확인한 환경: Apple M3·macOS에서 아래 테스트 명령 성공 (출처: [first-feature.md](docs/decisions/first-feature.md) 3절, `logs/daily/2026-11-23-*`). Windows·Linux는 아무도 확인하지 않았습니다.

### 환경 변수 (이름만)

값은 셸이나 각 폴더의 `.env`에 넣고 **저장소에 올리지 않습니다** (CODE-STYLE 8번). 예시는 `backend/.env.example`, `mobile/.env.example`에 있습니다.

| 이름 | 쓰는 곳 | 없으면 |
| --- | --- | --- |
| `DATABASE_URL` | backend | 기본값 `postgresql+psycopg://postgres@localhost:5432/jeonunsi` (docker `db`) |
| `TEST_DATABASE_URL` | backend 테스트 | 기본값 `db-test`(포트 55432). 테스트는 `DATABASE_URL`을 쓰지 않음 |
| `JWT_SECRET` | backend 로그인 토큰 서명 | 로그인·인증 API가 실패함 (기본값 없음). 테스트는 `conftest.py`가 테스트용 값을 넣음 |
| `INTERNAL_API_TOKEN` | backend `/internal/...` API의 `X-Internal-Token` | 내부 API가 401 |
| `AI_SERVICE_URL` | backend → AI 재계산 | 기본값 `http://127.0.0.1:8001` |
| `AI_INTERNAL_TOKEN` | backend·ai 둘 다 같은 값 | AI 내부 API가 401 → 운동 제출(API-026)이 실패 |
| `LLM_PROVIDER` | backend LLM | 기본 `mock`(모의 응답). 실제 제공사는 미정 |
| `EXPO_PUBLIC_API_URL` | mobile 서버 주소 | |
| `EXPO_PUBLIC_USE_MOCK` | mobile | `true`면 서버 대신 목데이터 |

(출처: `backend/app/core/config.py`, `backend/tests/conftest.py`, `backend/app/modules/submission/ai_recount.py`, `backend/app/modules/llm/client.py`, `docker-compose.yml`, [ai/README.md](ai/README.md) '내부 API')

---

## 빠른 실행

> 아래는 **팀원이 실제로 돌려 성공한 명령만** 옮겼습니다. 결과 숫자는 그날의 `main` 기준이라 지금은 더 많을 수 있습니다. 돌려 보지 않은 것은 `확인 필요`로 적었습니다.

### 1. 받기

```bash
git clone https://github.com/AIServiceT2/HealthService_d.git
cd HealthService_d
```

### 2. 테스트로 설치 확인 (가장 먼저)

```bash
# 서버 — 테스트 전용 DB를 띄우고 pytest
docker compose up -d db-test
cd backend
python3.11 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python -m pytest -q        # 2026-12-01: 450 passed (PR #187 CI. 경고 StarletteDeprecationWarning 1건은 알려진 것)
cd ..

# AI 엔진
cd ai
python3.11 -m venv .venv
.venv/bin/pip install -r requirements.txt   # mediapipe·opencv 포함. CI처럼 빼려면 requirements-ci.txt
.venv/bin/python -m pytest -q
cd ..

# 앱
cd mobile
npm ci
npm test              # 2026-11-23: 34 pass (2026-12-01 화면 개편(PR #194) 뒤에 다시 돌린 기록은 없음)
npm run typecheck     # 오류 없음
cd ..
```

(출처: [CLAUDE.md](CLAUDE.md) '기술 스택' 테스트 명령, `logs/daily/2026-11-23-성민규.md`·`2026-12-01-성민규.md`, [ai/README.md](ai/README.md) '설치')

`docker compose up -d db-test`가 `project name must not be empty`로 실패하면 아래 [자주 막히는 곳](#자주-막히는-곳)을 봅니다.

### 3. 서버 띄우기 (backend)

```bash
docker compose up -d db              # 개발 DB (5432)
cd backend
export JWT_SECRET=<로컬용 아무 값>          # 저장소에 올리지 않음
export INTERNAL_API_TOKEN=<로컬용 아무 값>
.venv/bin/python -m scripts.seed     # 테이블 생성 + 시드 사용자 1명 + SUBMITTED 스쿼트 30회 제출건 1건
.venv/bin/uvicorn app.main:app --port 8000
# 다른 터미널에서
curl http://localhost:8000/health    # {"status":"ok"}
```

- API 문서(Swagger): 서버를 띄운 뒤 `http://localhost:8000/docs` [추정: FastAPI 기본 경로, 팀이 따로 확인한 기록은 없음]
- 확인된 흐름 (2026-11-23 손범수): 시드 → `GET /health` → `POST /internal/submissions/{id}/snapshot` 200 `hitCount` 30 → 같은 `Idempotency-Key`로 다시 보내면 같은 결과 → 로그인 후 `GET /submissions/{id}/reward-preview` (출처: `logs/daily/2026-11-23-손범수.md`)
- 운동 제출(API-026)까지 하려면 AI 내부 API도 띄워야 합니다 → 아래 5번
- 2026-12-07 성민규 확인: 아래처럼 환경 변수를 한 줄에 주고 띄워 앱(웹)에서 로그인·화면 조회까지 됨. 포트 5432를 다른 프로젝트가 쓰고 있으면 `DATABASE_URL`의 포트만 바꿔 다른 PostgreSQL을 가리키면 됨 (그날은 임시 컨테이너 55433, 서버 8010으로 실행)

```bash
cd backend
DATABASE_URL=postgresql+psycopg://postgres@localhost:5432/jeonunsi \
JWT_SECRET=<로컬용 아무 값> INTERNAL_API_TOKEN=<로컬용 아무 값> LLM_PROVIDER=mock \
.venv/bin/uvicorn app.main:app --port 8000
```

- 시드 사용자로 로그인: `scripts.seed`가 출력한 이메일 + 시드 비밀번호. 로그인 요청 본문에 `"provider":"EMAIL"`이 있어야 함 (아래 [자주 막히는 곳](#자주-막히는-곳))

### 4. 앱 (mobile)

**웹 브라우저로 화면 확인 (2026-12-07 성민규 확인)** — 서버(3번)를 먼저 띄운 뒤:

```bash
cd mobile
npm ci
EXPO_PUBLIC_API_URL=http://localhost:8000 EXPO_PUBLIC_USE_MOCK=false npx expo start --web --port 8091
# 브라우저에서 http://localhost:8091
```

- 웹은 **화면 확인용**입니다. 서비스는 Android 앱이고 웹은 만들지 않습니다 (STACK.md 최종 선택. `react-native-web`이 들어 있는 이유는 STACK.md '결정과 다르게 된 것' 표). 카메라·자세 인식은 웹에서 실제 폰과 다르게 동작할 수 있습니다.
- 서버 없이 화면만 볼 때는 `EXPO_PUBLIC_USE_MOCK=true`.
- 같은 날 `npm test` 56 pass, `npm run typecheck` 오류 없음 (브랜치 `fix/layout-alignment`, PR #229).

**시연용 APK 빌드 (EAS Build, 2026-12-08 성민규 빌드 성공)** — Android SDK 없이 Expo 서버에서 빌드합니다. Expo 계정 로그인 필요 (`npx eas-cli login`).

```bash
cd mobile
npx eas-cli build -p android --profile preview
# 끝나면 나오는 링크에서 APK 다운로드 (expo.dev 빌드 페이지의 Download / Install)
```

- 서버 주소·mock 여부는 `mobile/eas.json`의 `preview.env`에 있고 **빌드할 때 APK 안에 고정**됩니다. 주소를 바꾸면 다시 빌드해야 합니다.
- 서명 키는 Expo 서버가 만들어 Expo 계정에 보관합니다 (저장소에 넣지 않음).
- 빌드 링크의 보관 기간은 `확인 필요`. 링크가 만료되면 다시 빌드해 맨 위 다운로드 링크를 바꿉니다.

**Android 폰 (개발 빌드)**

```bash
cd mobile
npm start             # 확인 필요
npm run android       # 확인 필요 — 개발 빌드(expo run:android), Android Studio 필요
```

- 폰에서 실행한 기록은 **아직 아무도 남기지 않았습니다** (`확인 필요`). 카메라·자세 인식 라이브러리를 쓰므로 Expo Go가 아니라 개발 빌드가 필요합니다 (STACK.md '개발 빌드와 시연 APK').
- 폰에서 PC 서버에 붙을 때 Android는 HTTP를 기본으로 막습니다. HTTPS 터널 등이 필요합니다 (STACK.md '예상 어려움과 대응').

### 5. AI 내부 API (ai)

```bash
# 도커 (저장소 루트에서)
docker compose -p jeonunsi up -d --build ai
curl http://localhost:8001/internal/health
# 또는 로컬 (ai/에서)
AI_INTERNAL_TOKEN=<로컬용 값> .venv/bin/uvicorn service.app:app --port 8001
```

백엔드에도 같은 `AI_INTERNAL_TOKEN`을 넣습니다. 엔진 도구(웹캠 데모 등)는 [ai/README.md](ai/README.md)를 봅니다. (출처: [ai/README.md](ai/README.md) '내부 API', 2026-11-09 확인)

### 자주 막히는 곳

| 증상 (오류 그대로) | 원인 | 해결 | 출처 |
| --- | --- | --- | --- |
| `column "user_id" of relation "workout_submission" does not exist`, `column "gender" of relation "app_user" does not exist` | 예전에 만든 DB에 옛 테이블이 남음. 마이그레이션 도구가 없고 `create_all`은 기존 테이블에 칼럼을 추가하지 않음 | 로컬 DB를 비움: `DROP SCHEMA public CASCADE; CREATE SCHEMA public;` (개발 DB면 시드를 다시 실행) | `logs/daily/2026-11-23-손범수.md`, `2026-11-24-강준석.md` |
| 로그인 400 | 로그인 요청에 `"provider":"EMAIL"`이 없음 | 요청 본문에 `provider` 추가 | `logs/daily/2026-11-23-손범수.md` |
| 길드 채팅 WebSocket 404, 로그 `No supported WebSocket library detected` | `backend/requirements.txt`에 `websockets`가 없음 (테스트는 통과) | 공유 파일이라 테크리더에게 요청 | `logs/daily/2026-11-24-강준석.md` |
| `project name must not be empty` (`docker compose up -d db-test`) | 저장소 폴더 이름이 한글이라 compose가 프로젝트 이름을 만들지 못하는 것으로 보임 [추정] | 이미 만든 컨테이너가 있으면 `docker start jeonunsi-db-test-1`로 켜기 (2026-12-01 강준석 성공). 처음이면 `docker compose -p jeonunsi up -d db-test`처럼 이름을 직접 주기 (`확인 필요`) | `logs/daily/2026-12-01-강준석.md` |
| `fatal: not a git repository` | 저장소를 iCloud 동기화 폴더에 두어 `.git/HEAD`가 내려받기 전 상태가 됨 | iCloud 밖 폴더에 받기 | `logs/daily/2026-11-23-손범수.md` |
| 테스트를 돌렸더니 개발 DB 시드가 사라짐 | (예전) 테스트가 개발 DB를 비움 | 지금은 `db-test`(55432)를 따로 씀. 테스트 전에 `docker compose up -d db-test` | [first-feature.md](docs/decisions/first-feature.md) 4절 |

- 앱 테스트는 지금 `tsx --test`(Node 테스트)로 돌고, STACK.md의 Jest + React Native Testing Library와 다릅니다. 어느 쪽으로 할지 테크리더 확인 필요 ([first-feature.md](docs/decisions/first-feature.md) 4절).
- 린트·포맷: 서버·앱은 `미정` (CODE-STYLE 2번). AI 엔진만 `ruff check`·`mypy rep_engine`을 CI에서 돌립니다.
- CI: `backend/`·`ai/`가 바뀐 push·PR에서만 GitHub Actions가 돕니다. 앱 CI는 없습니다.
- Claude Code를 처음 열면 `.mcp.json`의 프로젝트 MCP 서버 승인을 묻습니다. 서버 이름과 주소를 읽고 하나씩 승인합니다 ([mcp-use.md](docs/decisions/mcp-use.md) 1절).

---

## 문서 지도

### 먼저 볼 문서 (만들 것과 약속)

| 문서 | 무엇을 알 수 있나 |
| --- | --- |
| [docs/PRD.md](docs/PRD.md) | 제품 요구사항 v1.0: 첫 데모 흐름, 기능 표, 완료 기준, 미정 표 |
| [docs/requirements/backlog.md](docs/requirements/backlog.md) | 스토리 US-01~08, 인수 조건, 완료 표시와 근거 테스트 (2026-12-01 US-01·02·04·05 최종 확인. 인수 조건은 사람만 고침) |
| [docs/requirements/user-flows.md](docs/requirements/user-flows.md) | 첫 데모 사용자 흐름 |
| [docs/decisions/mvp-scope.md](docs/decisions/mvp-scope.md) | MVP 포함·제외와 이유, 제안서와 달라진 점 |
| [docs/STACK.md](docs/STACK.md) | 기술 스택 결정·이유·검증 계획 (LLM 제공사·예산은 보류) |
| [docs/API.md](docs/API.md) | 공통 규칙, API 목록(API-001~070), 노션 명세와 구현이 다른 곳 |
| [docs/DATA-MODEL.md](docs/DATA-MODEL.md) | 테이블·칼럼, 상태값, LLM에 보내지 않는 정보, 시드 데이터 |
| [docs/DESIGN.md](docs/DESIGN.md) | UI 방향(검정·형광 라임), 토큰, 화면 목록, 상태별 문구 (시안: [frontend/design/screens-draft.html](frontend/design/screens-draft.html)) |
| [docs/CODE-STYLE.md](docs/CODE-STYLE.md) | 이름 규칙, 공유 파일 담당, 테스트 이름에 `US-xx` |
| [docs/decisions/first-feature.md](docs/decisions/first-feature.md) | 첫 기능(US-02) 범위, 팀원별 실행 확인 |

### 도메인 조사와 규칙

| 문서 | 내용 |
| --- | --- |
| [docs/domain/README.md](docs/domain/README.md) | 조사 관점, 태그 규칙, 파일 규칙 |
| [docs/domain/01-first-look-glossary.md](docs/domain/01-first-look-glossary.md) | 첫인상, 용어 사전 |
| [docs/domain/02-people-flow-benchmark.md](docs/domain/02-people-flow-benchmark.md) | 사람, 현재 흐름, 기존 서비스, 논문 |
| [docs/domain/03-rules-states-llm.md](docs/domain/03-rules-states-llm.md) | 규칙(R1~), 상태 전이(3-2), LLM 자리(L1~L5) |
| [docs/domain/cards/](docs/domain/cards/) · [ai-check-log.md](docs/domain/ai-check-log.md) | 논문·자료 근거 카드 / AI에게 물어본 것과 확인 결과 |

### 고객·제안서·결정 기록

| 문서 | 내용 |
| --- | --- |
| [docs/decisions/topic-selection.md](docs/decisions/topic-selection.md) | 주제 후보 평가와 확정 |
| [docs/interview/mvp-assumptions-questions.md](docs/interview/mvp-assumptions-questions.md) | MVP 가설, 가정·위험, 미팅 질문지 |
| [docs/proposal/README.md](docs/proposal/README.md) · [draft.md](docs/proposal/draft.md) | 고객에게 낸 제안서 (이미 냈으므로 고치지 않음) |
| [docs/interview/client-meeting-1.md](docs/interview/client-meeting-1.md) | 1차 고객 미팅, 팀 결정 D1~D15 |
| [docs/interview/client-meeting-2.md](docs/interview/client-meeting-2.md) | 2차 고객 미팅 (2026-11-16, 시연 피드백) |
| [docs/decisions/stack-inputs.md](docs/decisions/stack-inputs.md) | 스택을 정하기 전 팀 경험·조건 |
| [docs/decisions/scaffold-log.md](docs/decisions/scaffold-log.md) | 뼈대 세우기 계획·결과·막힌 지점 |
| [docs/decisions/prd-review.md](docs/decisions/prd-review.md) | PRD 검토 지적과 팀 판단 |
| [docs/decisions/permissions.md](docs/decisions/permissions.md) · [mcp-use.md](docs/decisions/mcp-use.md) | Claude 권한 규칙 / MCP(Context7·Figma·Notion) 선택과 사용 기록 |
| [docs/notion-export/README.md](docs/notion-export/README.md) | 노션 API 명세·ERD·기능명세 JSON 내보내기 (참고 자료, 저장소 문서와 다르면 알림) |

### 팀 운영

| 문서 | 내용 |
| --- | --- |
| [docs/team/roles.md](docs/team/roles.md) | 역할과 교대 계획, 블록별 정리 담당 |
| [docs/team/working-agreement.md](docs/team/working-agreement.md) | 팀 작업 규칙 |
| [docs/team/claude-rules.md](docs/team/claude-rules.md) · [CLAUDE.md](CLAUDE.md) | Claude 팀 규칙 합의 기록 / Claude가 매 세션 읽는 지침 |
| [.github/pull_request_template.md](.github/pull_request_template.md) · [.github/ISSUE_TEMPLATE/](.github/ISSUE_TEMPLATE/) | PR·이슈 양식 |
| `logs/daily/YYYY-MM-DD-이름.md` | 매일 작업 기록 ([양식](logs/daily/daily-log-template.md)), 실행한 명령과 결과의 근거 |

### 코드 폴더 안 문서

| 문서 | 내용 |
| --- | --- |
| [ai/README.md](ai/README.md) | AI 엔진 설치·검사·내부 API·도구·데이터 수집 가이드 |
| [ai/docs/DECISIONS.md](ai/docs/DECISIONS.md) | 엔진 구현 결정·가정·팀 합의 필요 항목 (D-xx) |
| [ai/test_vectors/README.md](ai/test_vectors/README.md) | 앱 구현과 엔진 결과를 맞추는 테스트 벡터 |
| [backend/static/voice/README.md](backend/static/voice/README.md) | 운동 중 음성 안내 녹음 파일: 목소리 5개(`voice1`~`voice5`) 폴더와 파일 이름 규칙 (API-071) |
| [tools/voice-clone/README.md](tools/voice-clone/README.md) | 목소리 복제로 음성 안내 멘트를 만드는 순서 (녹음 → 설치 → 학습 → 생성) |

---

## 팀

| 항목 | 내용 |
| --- | --- |
| 팀명 | 표백제 |
| 배정받은 큰 도메인 | 개인 운동·건강관리 지원 서비스 |
| 기간 | 8주, 5명. 3주차 첫 데모, 8주 안에 MVP (출처: [STACK.md](docs/STACK.md) '우리 팀 상황') |

| 이름 | GitHub 아이디 | S1 역할 |
| --- | --- | --- |
| 김지은 | [jieun0903](https://github.com/jieun0903) | 팀 리더 (프로덕트 오너 겸) |
| 성민규 | [rhtnddd](https://github.com/rhtnddd) | 테크 리드 |
| 이시은 | [Sieun0225](https://github.com/Sieun0225) | 개발자 1 |
| 손범수 | [sonbumsu](https://github.com/sonbumsu) | 개발자 2 |
| 강준석 | [Kangjunseok09](https://github.com/Kangjunseok09) | 테스트 담당 |

역할은 스프린트마다 교대합니다 ([roles.md](docs/team/roles.md)).

### 세부 주제 필수 조건

| 조건 | 우리 주제에서는 | 자세히 |
| --- | --- | --- |
| LLM이 서비스 기능 안에서 쓰인다 | 전투 서사(L3)·자세 교정 코멘트(L4)를 결과 화면에, 기록 요약(L1)·이상치 설명(L2)을 확인자 화면에 보여 준다. 백엔드에서만 호출하고, 운동 횟수·보상·상태는 바꾸지 않는다. 제공사는 미정이라 지금은 모의 응답 | [PRD](docs/PRD.md) 7절, [STACK](docs/STACK.md) 'LLM 연결' |
| 핵심 대상에 상태 전이가 있다 | 운동 제출건: `SUBMITTED → PREPARED → APPROVED`(AI 자동 승인) `→ REWARDED`. 확신도 기준 미만이면 `PREPARED → PENDING_REVIEW → APPROVED / REJECTED → CLOSED`. 승인 전 `CANCELED` | [PRD](docs/PRD.md) 7절, [03 3-2](docs/domain/03-rules-states-llm.md) |

---

## 작업 규칙

자세한 규칙은 [docs/team/working-agreement.md](docs/team/working-agreement.md)와 [CLAUDE.md](CLAUDE.md) '팀 규칙'에 있습니다. 핵심만 적습니다.

- `main`에 바로 커밋하거나 force push하지 않습니다. 브랜치(`feat/…`, `fix/…`, `docs/주제`) → PR → 병합.
- 커밋 메시지는 `종류: 내용` (한국어). 종류는 `feat` `edit` `rm` `fix` `refactor` `format` `docs`.
- 병합 전에 팀원 1명이 GitHub에서 Approve. 작성자가 혼자 병합하지 않습니다.
- PR 본문에 그 블록의 정리 담당을 적고, 담당이 있는 파일을 고칠 때는 먼저 말합니다. 공유 파일(설정·의존성·`API.md`·`DATA-MODEL.md` 등)은 담당만 고칩니다 ([CODE-STYLE.md](docs/CODE-STYLE.md) 4번).
- 테스트 기대값을 구현에 맞춰 바꾸지 않습니다. 실행하지 않은 명령을 '확인됨'으로 적지 않습니다.
- `.env` 같은 비밀 값 파일은 저장소에 올리지 않습니다.

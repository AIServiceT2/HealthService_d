"""서버 진입점. 모듈형 모놀리스: 서버는 하나, 기능은 app/modules/<모듈>/로 나눈다.

모듈마다 router.py(API)·service.py(규칙)·schemas.py(입출력)·models.py(테이블)를 두고,
다른 모듈은 service를 통해서만 부른다 (docs/decisions/scaffold-log.md 1절).
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.errors import install_error_handlers
from app.modules.auth.router import router as auth_router
from app.modules.battle.router import router as battle_router
from app.modules.character.router import router as character_router
from app.modules.guild.router import router as guild_router
from app.modules.guild_chat.router import router as guild_chat_router
from app.modules.health.router import router as health_router
from app.modules.llm.router import router as llm_router
from app.modules.profile_photo.router import router as profile_photo_router
from app.modules.result.router import router as result_router
from app.modules.review.router import router as review_router
from app.modules.reward.router import router as reward_router
from app.modules.snapshot.router import router as snapshot_router
from app.modules.submission.router import router as submission_router
from app.modules.submission.router import stub_router as submission_stub_router
from app.modules.workout_session.router import router as workout_session_router
from app.modules.workout_session.voice_cues import STATIC_DIR

app = FastAPI(title="전운시 API")
install_error_handlers(app)  # 에러 본문 { code, message, details } (노션 API 명세서 공통 규칙)

# CORS: 웹 미리보기(npx expo start --web, localhost:8081 등)에서 API를 부를 수 있게 모든 출처를 허용한다.
# 폰 앱(Android)은 CORS 영향을 받지 않는다. 인증은 쿠키가 아니라 Authorization 헤더라 credentials는 끈다.
# [제안·팀 확인 필요] 배포(Render) 전에 허용 출처를 좁힐지 서버 담당이 정한다.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["ETag"],  # 동시 수정 검사(If-Match)에 쓰는 version (API.md 공통 규칙)
    allow_credentials=False,
)
app.include_router(health_router)
app.include_router(submission_router)

# 아래는 노션 'API 명세서' MVP 필수(API-001~051)의 빈 API. 기능 없이 501을 돌려준다.
app.include_router(auth_router)
app.include_router(character_router)
app.include_router(guild_router)
app.include_router(guild_chat_router)
app.include_router(workout_session_router)
app.include_router(submission_stub_router)
app.include_router(snapshot_router)
app.include_router(review_router)
app.include_router(reward_router)
app.include_router(battle_router)
app.include_router(result_router)
app.include_router(llm_router)
app.include_router(profile_photo_router)  # [추가] 프로필 사진 (노션 명세에 없음)

# 음성 안내 녹음 파일 (API-071). backend/static/voice/<멘트 코드>.m4a → /static/voice/<멘트 코드>.m4a
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

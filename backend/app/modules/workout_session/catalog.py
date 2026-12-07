"""운동 카탈로그 (노션 API-018·019·020).

노션 ERD는 EXERCISE_TYPE 테이블(code, name, daily_cap)이지만, 지금은 MVP 운동이 스쿼트 1종이고
값을 바꾸는 API가 없어 코드 상수로 둔다 [제안·팀 확인 필요]. 운동이 늘거나 운영자가 바꾸게 되면 테이블로 옮긴다.
"""

from dataclasses import dataclass

# ai/ 렙 판정 엔진의 카탈로그 파일(ai/config/catalog/cat_2026-12-07d.yaml)과 같은 버전.
# 2026-12-07: cat_2026-11-01 → cat_2026-12-07 (스쿼트 인정 깊이 100° → 110°)
#           → cat_2026-12-07b (엔진이 판정할 수 있는 15종목 전부. cat_2026-11-24 + 스쿼트 110°, 스쿼트 자세 확인 뺌)
#           → cat_2026-12-07c (15종목 인정 기준을 낮춤. MoveNet 좌표로는 인정이 너무 빡빡함, [가정]).
#           → cat_2026-12-07d (MoveNet 좌표의 확신도 보정 추가. 자동 승인 기준 0.90은 그대로, [가정]).
# 노션 예시 값은 "2026.11-1"이지만 서버 재계산(API-026)이 이 버전으로 엔진 기준값을 찾으므로 엔진 쪽 이름을 따른다
CATALOG_VERSION = "cat_2026-12-07d"


@dataclass(frozen=True)
class Exercise:
    code: str
    name: str
    daily_cap: int  # 일일 인정 상한 (client-meeting-1 질의응답 3: 스쿼트 200회)


# 2026-12-07: 스쿼트 1종 → AI 엔진이 판정할 수 있는 15종 전부 (성민규 요청으로 MVP 범위를 넓힘. mvp-scope.md 갱신은 팀이 함).
# 이름은 앱 src/workout/catalog.ts와 같다. 일일 상한은 스쿼트(200, client-meeting-1 질의응답 3)만 근거가 있고
# 나머지는 정해지지 않아 스쿼트와 같은 200으로 둔다 [가정·팀 확인 필요].
_DEFAULT_CAP = 200
EXERCISES: dict[str, Exercise] = {
    e.code: e
    for e in (
        Exercise(code="SQUAT", name="스쿼트", daily_cap=200),
        Exercise(code="LUNGE", name="런지", daily_cap=_DEFAULT_CAP),
        Exercise(code="SIDE_LUNGE", name="사이드 런지", daily_cap=_DEFAULT_CAP),
        Exercise(code="GLUTE_BRIDGE", name="글루트 브릿지", daily_cap=_DEFAULT_CAP),
        Exercise(code="SIDE_LEG_LIFT", name="사이드 레그 리프트", daily_cap=_DEFAULT_CAP),
        Exercise(code="DONKEY_KICK", name="돈키 킥", daily_cap=_DEFAULT_CAP),
        Exercise(code="CALF_RAISE", name="카프 레이즈", daily_cap=_DEFAULT_CAP),
        Exercise(code="PUSHUP", name="푸시업", daily_cap=_DEFAULT_CAP),
        Exercise(code="INVERTED_SHOULDER_PRESS", name="인버티드 숄더 프레스", daily_cap=_DEFAULT_CAP),
        Exercise(code="SITUP", name="윗몸 일으키기", daily_cap=_DEFAULT_CAP),
        Exercise(code="REVERSE_CRUNCH", name="리버스 크런치", daily_cap=_DEFAULT_CAP),
        Exercise(code="BIRD_DOG", name="버드독", daily_cap=_DEFAULT_CAP),
        Exercise(code="SUPERMAN", name="슈퍼맨", daily_cap=_DEFAULT_CAP),
        Exercise(code="HIGH_KNEE", name="하이 니", daily_cap=_DEFAULT_CAP),
        Exercise(code="MOUNTAIN_CLIMBER", name="마운틴 클라이머", daily_cap=_DEFAULT_CAP),
    )
}


# 좌표 청크 크기 가안 (노션 API-020·022, ai/ SPEC 3.2). 판정 기준이 아니라 API 계약값
CHUNK_MAX_FRAMES = 300
CHUNK_MAX_BYTES = 262144

# 음성 안내 녹음 파일 (API-071)

목소리 5개(`voice1`~`voice5`)마다 폴더가 있고, 폴더 안에 **멘트 코드와 같은 이름**으로 녹음 파일을 넣는다.

```
backend/static/voice/
├── voice1/COUNT_1.m4a … COUNT_30.m4a, SET_DONE.m4a, WORKOUT_DONE.m4a,
│          FORM_SQUAT_OUT_OF_FRAME.m4a, FORM_SQUAT_TOO_FAST.m4a, FORM_SQUAT_SHALLOW_DEPTH.m4a
├── voice2/ …
├── voice3/ …
├── voice4/ …
└── voice5/ …
```

- 대본(멘트 코드·문구)은 5명이 같다. 목록은 `app/modules/workout_session/voice_cues.py`의 `VOICE_CUES`에 있다.
- 목소리 id·표시 이름은 같은 파일의 `VOICES`에 있다 (가안: `voice1` / 목소리 1).
- 지원 확장자: `.m4a`, `.mp3` (같은 코드에 둘 다 있으면 `.m4a`). 파일 이름은 대소문자까지 같아야 한다.
- 파일이 있으면 `GET /voice-cues?voiceId=voice2`의 `audioUrl`이 `/static/voice/voice2/<파일>` 주소로 채워지고, 없으면 `null`이다.
- 파일을 넣거나 바꾸면 커밋하고 서버를 다시 배포한다. 앱은 다시 빌드하지 않아도 된다.
- 사용자가 고른 목소리는 폰에만 저장한다 (서버에 보내지 않음).

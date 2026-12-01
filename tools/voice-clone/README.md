# 목소리 복제 (음성 안내 멘트 만들기)

개발자 목소리 5개(`voice1`~`voice5`)로 음성 안내 멘트(API-071, 기능명세 JN-039) 파일을 만드는 도구다.
[GPT-SoVITS](https://github.com/RVC-Boss/GPT-SoVITS)(코드·가중치 MIT)를 녹음 1~2분으로 미세 조정한다. **LLM이 아니라 음성 합성 모델**이고,
개발 중에 한 번만 로컬 Mac에서 돌린다. 앱·서버는 만들어진 `.m4a` 파일만 쓴다.

- 도구 선택: 2026-11-24 팀 결정 (GPT-SoVITS). 결정 기록은 `docs/decisions/`에 따로 남길 것 `[확인 필요]`
- 녹음 원본·모델·학습 결과(`recordings/`, `work/`)는 개인정보·용량 문제로 **저장소에 올리지 않는다** (`.gitignore`)
- 목소리 복제는 본인 동의를 받은 개발자 목소리만 쓴다

## 1. 녹음

`sentences.txt`의 20문장을 순서대로 읽는다 (1인당 약 1분 30초~2분). 조용한 곳, 같은 마이크, 밝은 코치 말투.

```
tools/voice-clone/recordings/voice1/   ← 20문장을 이어 읽은 파일 1개, 또는 01~20 번호 파일 20개
```

## 2. 설치 (한 번만)

필요: Homebrew `ffmpeg`, `uv`, 디스크 여유 15GB 이상 `[추정]`

```bash
cd tools/voice-clone
mkdir -p work && git clone --depth 1 https://github.com/RVC-Boss/GPT-SoVITS.git work/GPT-SoVITS
bash setup.sh
```

`setup.sh`는 공식 `install.sh`(conda 필요)와 같은 단계를 `uv` 가상환경으로 실행한다: PyTorch·의존성 설치, 사전학습 모델(약 4.6GB)·G2PW·nltk·open_jtalk 내려받기.

## 3. 실행 (목소리마다)

```bash
cd tools/voice-clone
PY=work/GPT-SoVITS/.venv/bin/python
$PY prepare_data.py voice1     # 녹음 → 문장별 wav + 대본 목록 (파일 1개면 받아쓰기로 문장 경계를 찾음)
$PY train.py voice1            # 미세 조정 (Mac은 CPU로만 학습해서 오래 걸림)
$PY generate_cues.py voice1    # 멘트 35개 → backend/static/voice/voice1/*.m4a
$PY generate_cues.py voice1 COUNT_1 SET_DONE   # 이상한 멘트만 다시 만들기
$PY generate_cues.py voice1 --extra            # extra_cues.txt의 대본 밖 멘트 → work/extra/voice1/*.m4a (서버에 안 올라감)
```

`extra_cues.txt`는 들어 보고 고르는 [가안] 문구다. 앱에서 쓰려면 서버 `VOICE_CUES`에 코드를 추가하는 PR이 따로 필요하다.

## 4. 확인

`backend/static/voice/voiceN/`의 파일을 **사람이 직접 들어 보고** 이상한 멘트만 다시 만든다. 괜찮으면 커밋 → 서버 재배포.

"""학습한 목소리로 음성 안내 멘트(API-071) 파일을 만든다.

사용: (GPT-SoVITS 가상환경에서) python tools/voice-clone/generate_cues.py voice1 [--extra] [멘트 코드 ...]
멘트 코드를 주면 그 멘트만 다시 만든다 (예: COUNT_1 SET_DONE).
--extra: 대본 대신 extra_cues.txt의 추가 멘트를 만들어 work/extra/<voice>/에 저장한다 (서버에 안 올라감).

대본은 backend/app/modules/workout_session/voice_cues.py의 VOICE_CUES를 그대로 쓴다.
참고 음성은 학습 데이터 중 3~10초인 문장(기본 07번 "한 세트 완료! ...")을 쓴다 (GPT-SoVITS 참고 음성 길이 제한).
결과: backend/static/voice/<voice>/<멘트 코드>.m4a
"""

import os
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
GSV = HERE / "work" / "GPT-SoVITS"
VERSION = "v2Pro"
PM = "GPT_SoVITS/pretrained_models"
REF_PREFERRED = 7  # sentences.txt 07번 (코치 말투)

sys.path.insert(0, str(ROOT / "backend"))
from app.modules.workout_session.voice_cues import VOICE_CUES  # noqa: E402  (외부 라이브러리 없는 상수 파일)


def _latest(folder: Path, prefix: str, ext: str) -> Path:
    files = sorted(folder.glob(f"{prefix}*{ext}"), key=lambda p: p.stat().st_mtime)
    if not files:
        sys.exit(f"학습된 모델이 없음: {folder}/{prefix}*{ext} (train.py 먼저)")
    return files[-1]


def _duration(path: Path) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        capture_output=True, text=True, check=True,
    )
    return float(out.stdout.strip())


def _pick_ref(voice: str) -> tuple[Path, str]:
    data_dir = HERE / "work" / "data" / voice
    rows = (data_dir / f"{voice}.list").read_text(encoding="utf8").strip().splitlines()
    order = [REF_PREFERRED - 1] + [i for i in range(len(rows)) if i != REF_PREFERRED - 1]
    for i in order:
        path, _, _, text = rows[i].split("|", 3)
        if 3.2 <= _duration(Path(path)) <= 9.8:
            return Path(path), text
    sys.exit("3~10초인 학습 문장이 없어 참고 음성을 고를 수 없음")


def main(voice: str, only: set[str], extra: bool = False) -> None:
    os.chdir(GSV)
    sys.path[:0] = [str(GSV), str(GSV / "GPT_SoVITS")]
    import soundfile as sf
    from GPT_SoVITS.TTS_infer_pack.TTS import TTS, TTS_Config

    exp = f"jeonunsi_{voice}"
    gpt = _latest(GSV / f"GPT_weights_{VERSION}", exp, ".ckpt")
    sovits = _latest(GSV / f"SoVITS_weights_{VERSION}", exp, ".pth")
    print(f"GPT: {gpt.name}\nSoVITS: {sovits.name}")
    tts = TTS(
        TTS_Config(
            {
                "custom": {
                    "device": "cpu",
                    "is_half": False,
                    "version": VERSION,
                    "t2s_weights_path": str(gpt),
                    "vits_weights_path": str(sovits),
                    "bert_base_path": f"{PM}/chinese-roberta-wwm-ext-large",
                    "cnhuhbert_base_path": f"{PM}/chinese-hubert-base",
                }
            }
        )
    )
    ref, ref_text = _pick_ref(voice)
    print(f"참고 음성: {ref.name} ({ref_text})")

    if extra:
        # 대본 밖 추가 멘트: 들어 보고 고르는 용도라 서버 폴더가 아닌 work/extra/에 저장 (저장소에 안 올라감)
        out_dir = HERE / "work" / "extra" / voice
        cues = [(code, text) for code, text in _extra_cues() if not only or code in only]
    else:
        out_dir = ROOT / "backend" / "static" / "voice" / voice
        cues = [(c.code, c.text) for c in VOICE_CUES if not only or c.code in only]
    out_dir.mkdir(parents=True, exist_ok=True)
    for n, (code, text) in enumerate(cues, 1):
        sr, audio = next(
            tts.run(
                {
                    "text": text,
                    "text_lang": "ko",
                    "ref_audio_path": str(ref),
                    "prompt_text": ref_text,
                    "prompt_lang": "ko",
                    "text_split_method": "cut0",  # 짧은 멘트라 자르지 않음
                    "seed": 1234,  # 다시 만들어도 같은 결과
                    "parallel_infer": False,
                }
            )
        )
        with tempfile.NamedTemporaryFile(suffix=".wav") as wav:
            sf.write(wav.name, audio, sr)
            dst = out_dir / f"{code}.m4a"
            subprocess.run(
                ["ffmpeg", "-y", "-loglevel", "error", "-i", wav.name, "-ac", "1", "-c:a", "aac", "-b:a", "96k", str(dst)],
                check=True,
            )
        print(f"[{n}/{len(cues)}] {code} ← {text}", flush=True)
    print(f"완료: {out_dir}")


def _extra_cues() -> list[tuple[str, str]]:
    """extra_cues.txt의 '파일 이름|문구' 줄 (# 줄·빈 줄은 무시)."""
    rows = []
    for line in (HERE / "extra_cues.txt").read_text(encoding="utf8").splitlines():
        line = line.strip()
        if line and not line.startswith("#"):
            code, text = line.split("|", 1)
            rows.append((code.strip(), text.strip()))
    return rows


if __name__ == "__main__":
    args = sys.argv[1:]
    extra = "--extra" in args
    args = [a for a in args if a != "--extra"]
    if not args:
        sys.exit("사용: python generate_cues.py <voice1~voice5> [--extra] [멘트 코드 ...]")
    main(args[0], set(args[1:]), extra)

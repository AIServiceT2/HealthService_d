"""녹음 → GPT-SoVITS 학습 데이터 (문장별 wav + .list).

사용: (GPT-SoVITS 가상환경에서) python tools/voice-clone/prepare_data.py voice1

녹음은 tools/voice-clone/recordings/<voice>/ 에 둔다.
- 01~20으로 번호를 붙인 파일 20개면 그대로 문장 번호에 맞춘다.
- 파일 하나에 20문장을 순서대로 읽었으면 음성 인식(faster-whisper)으로 받아쓴 뒤 sentences.txt와 글자 단위로 맞춰
  문장 경계를 찾는다. 학습 대본은 받아쓴 글이 아니라 sentences.txt 원문을 쓴다.

결과: tools/voice-clone/work/data/<voice>/wavs/NN.wav, <voice>.list (경로|화자|ko|문장)
"""

import difflib
import re
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SENTENCES = [s.strip() for s in (HERE / "sentences.txt").read_text(encoding="utf8").splitlines() if s.strip()]
AUDIO_EXT = {".wav", ".mp3", ".m4a", ".flac", ".ogg"}
PAD = 0.12  # 자를 때 앞뒤로 남기는 여유(초)
MIN_MATCH = 0.5  # 문장 글자 중 받아쓰기와 맞은 비율이 이보다 낮으면 멈춘다


_TENS = ["", "열", "스물", "서른"]
_ONES = ["", "하나", "둘", "셋", "넷", "다섯", "여섯", "일곱", "여덟", "아홉"]


def _native_number(m: re.Match) -> str:
    """받아쓰기가 '1, 2, 3'·'7시'처럼 쓴 숫자를 대본처럼 '하나, 둘'·'일곱'으로 바꾼다 (1~39)."""
    n = int(m.group())
    return _TENS[n // 10] + _ONES[n % 10] if 1 <= n <= 39 else m.group()


def _norm(text: str) -> str:
    """비교용: 한글·숫자만 남김."""
    return re.sub(r"[^가-힣0-9]", "", re.sub(r"\d+", _native_number, text))


def _cut(src: Path, dst: Path, start: float | None = None, end: float | None = None) -> None:
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", str(src)]
    if start is not None:
        cmd += ["-ss", f"{start:.3f}", "-to", f"{end:.3f}"]
    cmd += ["-ac", "1", "-ar", "32000", "-c:a", "pcm_s16le", str(dst)]
    subprocess.run(cmd, check=True)


def _duration(path: Path) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        capture_output=True, text=True, check=True,
    )
    return float(out.stdout.strip())


def _align_single_file(src: Path, asr_dir: Path) -> list[tuple[float, float, float, str]]:
    """한 파일 안의 20문장 경계를 찾는다. [(start, end, 맞은 비율, 받아쓴 글)]"""
    from faster_whisper import WhisperModel

    model = WhisperModel("small", device="cpu", compute_type="int8", download_root=str(asr_dir))
    segments, _ = model.transcribe(
        str(src),
        language="ko",
        word_timestamps=True,
        vad_filter=False,
        # 대본을 미리 알려 주면 숫자를 '1, 2'가 아니라 '하나, 둘'로 받아쓰기 쉬워진다
        initial_prompt=" ".join(SENTENCES),
    )
    asr_chars: list[str] = []
    asr_times: list[float] = []
    for seg in segments:
        for w in seg.words or []:
            chars = _norm(w.word)
            if not chars:
                continue
            step = (w.end - w.start) / len(chars)
            for k, ch in enumerate(chars):
                asr_chars.append(ch)
                asr_times.append(w.start + step * (k + 0.5))

    script_chars: list[str] = []
    owner: list[int] = []
    for i, s in enumerate(SENTENCES):
        for ch in _norm(s):
            script_chars.append(ch)
            owner.append(i)

    matcher = difflib.SequenceMatcher(None, script_chars, asr_chars, autojunk=False)
    hits: list[list[int]] = [[] for _ in SENTENCES]  # 문장별로 맞은 받아쓰기 글자 위치
    for a, b, size in matcher.get_matching_blocks():
        for k in range(size):
            hits[owner[a + k]].append(b + k)

    result = []
    for i, s in enumerate(SENTENCES):
        n = len(_norm(s))
        if not hits[i]:
            result.append((-1.0, -1.0, 0.0, ""))
            continue
        lo, hi = min(hits[i]), max(hits[i])
        result.append((asr_times[lo], asr_times[hi], len(hits[i]) / n, "".join(asr_chars[lo : hi + 1])))
    return result


def main(voice: str) -> None:
    rec_dir = HERE / "recordings" / voice
    out_dir = HERE / "work" / "data" / voice
    wav_dir = out_dir / "wavs"
    wav_dir.mkdir(parents=True, exist_ok=True)
    files = sorted(p for p in rec_dir.iterdir() if p.suffix.lower() in AUDIO_EXT)
    if not files:
        sys.exit(f"녹음 파일이 없음: {rec_dir}")

    numbered = {int(m.group(1)): p for p in files if (m := re.match(r"^(\d{1,2})\b", p.stem))}
    if len(files) == len(SENTENCES) and sorted(numbered) == list(range(1, len(SENTENCES) + 1)):
        print("문장별 파일 20개 → 그대로 사용")
        for n, p in numbered.items():
            _cut(p, wav_dir / f"{n:02d}.wav")
    elif len(files) == 1:
        src = files[0]
        total = _duration(src)
        print(f"파일 1개({total:.1f}초) → 받아쓰기로 문장 경계 찾기")
        spans = _align_single_file(src, HERE / "work" / "asr_models")
        bad = [i + 1 for i, (_, _, r, _) in enumerate(spans) if r < MIN_MATCH]
        for i, (st, en, r, heard) in enumerate(spans):
            print(f"{i + 1:02d} {st:6.2f}~{en:6.2f}s 맞음 {r:4.0%} | 대본: {SENTENCES[i]} | 들림: {heard}")
        if bad:
            sys.exit(f"대본과 잘 맞지 않는 문장: {bad}. 그 문장만 따로 녹음하거나 01~20 파일로 나눠 주세요.")
        for i, (st, en, _, _) in enumerate(spans):
            # 다음·이전 문장과의 중간 지점까지만 여유를 둔다
            prev_end = spans[i - 1][1] if i > 0 else 0.0
            next_start = spans[i + 1][0] if i + 1 < len(spans) else total
            start = max(st - PAD, (prev_end + st) / 2, 0.0)
            end = min(en + PAD + 0.25, (en + next_start) / 2, total)  # 마지막 글자 소리가 끝날 시간을 조금 더 줌
            if end <= start:
                sys.exit(f"{i + 1:02d}번 문장 경계가 겹침 ({start:.2f}~{end:.2f}). 파일을 나눠 주세요.")
            _cut(src, wav_dir / f"{i + 1:02d}.wav", start, end)
    else:
        sys.exit("녹음은 '20문장을 읽은 파일 1개' 또는 '01~20 번호 파일 20개'여야 합니다.")

    lines = [f"{(wav_dir / f'{i + 1:02d}.wav').resolve()}|{voice}|ko|{s}" for i, s in enumerate(SENTENCES)]
    (out_dir / f"{voice}.list").write_text("\n".join(lines) + "\n", encoding="utf8")
    print(f"완료: {out_dir / f'{voice}.list'}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("사용: python prepare_data.py <voice1~voice5>")
    main(sys.argv[1])

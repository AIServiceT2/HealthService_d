"""GPT-SoVITS 미세 조정 (웹 화면의 1A 전처리 → 1Ba SoVITS 학습 → 1Bb GPT 학습을 그대로 순서대로 실행).

사용: (GPT-SoVITS 가상환경에서) python tools/voice-clone/train.py voice1 [--from sovits|gpt]
먼저 prepare_data.py로 work/data/<voice>/ 를 만든다.
--from gpt: 전처리·SoVITS를 건너뛰고 GPT 학습만 (중간에 끊겼으면 마지막 체크포인트부터 이어서) 한다.

버전은 GPT-SoVITS 웹 화면 기본값 v2Pro. Mac은 GPU 학습 품질 문제로 CPU로만 학습한다 (GPT-SoVITS README).
학습 횟수·배치 크기는 웹 화면 기본값(SoVITS 8회, GPT 15회, 배치 = 메모리GB/4, 반정밀도 없으면 절반)을 따른다.
결과: work/GPT-SoVITS/SoVITS_weights_v2Pro/, GPT_weights_v2Pro/ 에 jeonunsi_<voice> 이름으로 저장
"""

import json
import os
import subprocess
import sys
from pathlib import Path

import psutil
import yaml

HERE = Path(__file__).resolve().parent
GSV = HERE / "work" / "GPT-SoVITS"
VERSION = "v2Pro"
PM = "GPT_SoVITS/pretrained_models"
SOVITS_EPOCHS = 8
GPT_EPOCHS = 15


def _run(script: str, env: dict[str, str], *args: str) -> None:
    print(f"\n=== {script} {' '.join(args)}", flush=True)
    subprocess.run([sys.executable, "-s", script, *args], cwd=GSV, env={**os.environ, **env}, check=True)


def main(voice: str, start: str = "prep") -> None:
    data_dir = HERE / "work" / "data" / voice
    inp_text = str(data_dir / f"{voice}.list")
    inp_wav_dir = str(data_dir / "wavs")
    if not Path(inp_text).is_file():
        sys.exit(f"학습 데이터가 없음: {inp_text} (prepare_data.py 먼저)")

    exp_name = f"jeonunsi_{voice}"
    opt_dir = f"logs/{exp_name}"
    tmp = GSV / "TEMP"
    tmp.mkdir(exist_ok=True)
    batch = max(1, int(psutil.virtual_memory().total / 1024**3 / 4) // 2)  # 웹 화면 기본값, CPU라 반정밀도 없음

    base = {
        "version": VERSION,
        "is_half": "False",
        "i_part": "0",
        "all_parts": "1",
        "_CUDA_VISIBLE_DEVICES": "0",
        "exp_name": exp_name,
        "opt_dir": opt_dir,
        "inp_text": inp_text,
        "inp_wav_dir": inp_wav_dir,
        "TEMP": str(tmp),
        "KMP_DUPLICATE_LIB_OK": "TRUE",
        # 전처리·학습 스크립트가 `text`, `module` 같은 GPT_SoVITS 안 패키지를 바로 import 한다
        "PYTHONPATH": f"{GSV}:{GSV / 'GPT_SoVITS'}",
    }
    (GSV / opt_dir).mkdir(parents=True, exist_ok=True)
    # 학습 결과 저장 폴더 (웹 화면은 시작할 때 만들어 두지만 스크립트로 돌리면 없어서 저장이 실패한다)
    (GSV / f"SoVITS_weights_{VERSION}").mkdir(exist_ok=True)
    (GSV / f"GPT_weights_{VERSION}").mkdir(exist_ok=True)
    s2_config = f"GPT_SoVITS/configs/s2{VERSION}.json"
    if start == "prep":
        _prepare(base, opt_dir, s2_config)
    if start in ("prep", "sovits"):
        _train_sovits(base, opt_dir, s2_config, tmp, voice, exp_name, batch)
    _train_gpt(base, opt_dir, tmp, voice, exp_name, batch)
    print(f"\n학습 완료: {exp_name}")


def _prepare(base: dict[str, str], opt_dir: str, s2_config: str) -> None:
    # 1Aa 글자 → 발음·BERT 특징
    _run("GPT_SoVITS/prepare_datasets/1-get-text.py", {**base, "bert_pretrained_dir": f"{PM}/chinese-roberta-wwm-ext-large"})
    os.replace(GSV / opt_dir / "2-name2text-0.txt", GSV / opt_dir / "2-name2text.txt")

    # 1Ab 음성 특징 (+ v2Pro 화자 특징)
    env_b = {
        **base,
        "cnhubert_base_dir": f"{PM}/chinese-hubert-base",
        "sv_path": f"{PM}/sv/pretrained_eres2netv2w24s4ep4.ckpt",
    }
    _run("GPT_SoVITS/prepare_datasets/2-get-hubert-wav32k.py", env_b)
    _run("GPT_SoVITS/prepare_datasets/2-get-sv.py", env_b)

    # 1Ac 의미 토큰
    _run(
        "GPT_SoVITS/prepare_datasets/3-get-semantic.py",
        {**base, "pretrained_s2G": f"{PM}/v2Pro/s2Gv2Pro.pth", "s2config_path": s2_config},
    )
    part = (GSV / opt_dir / "6-name2semantic-0.tsv").read_text(encoding="utf8").strip("\n")
    (GSV / opt_dir / "6-name2semantic.tsv").write_text("item_name\tsemantic_audio\n" + part + "\n", encoding="utf8")
    (GSV / opt_dir / "6-name2semantic-0.tsv").unlink()


def _train_sovits(base, opt_dir, s2_config, tmp, voice, exp_name, batch) -> None:
    # 1Ba SoVITS 학습
    data = json.loads((GSV / s2_config).read_text())
    data["train"].update(
        fp16_run=False,
        batch_size=batch,
        epochs=SOVITS_EPOCHS,
        text_low_lr_rate=0.4,
        pretrained_s2G=f"{PM}/v2Pro/s2Gv2Pro.pth",
        pretrained_s2D=f"{PM}/v2Pro/s2Dv2Pro.pth",
        if_save_latest=True,
        if_save_every_weights=True,
        save_every_epoch=4,
        gpu_numbers="0",
        grad_ckpt=False,
        lora_rank=32,
    )
    data["model"]["version"] = VERSION
    data["data"]["exp_dir"] = data["s2_ckpt_dir"] = opt_dir
    data["save_weight_dir"] = f"SoVITS_weights_{VERSION}"
    data["name"] = exp_name
    data["version"] = VERSION
    (GSV / opt_dir / f"logs_s2_{VERSION}").mkdir(exist_ok=True)
    s2_tmp = tmp / f"tmp_s2_{voice}.json"
    s2_tmp.write_text(json.dumps(data))
    _run("GPT_SoVITS/s2_train.py", base, "--config", str(s2_tmp))


def _train_gpt(base, opt_dir, tmp, voice, exp_name, batch) -> None:
    # 1Bb GPT 학습
    s1 = yaml.safe_load((GSV / "GPT_SoVITS/configs/s1longer-v2.yaml").read_text())
    s1["train"].update(
        precision="32",
        batch_size=batch,
        epochs=GPT_EPOCHS,
        save_every_n_epoch=5,
        if_save_every_weights=True,
        if_save_latest=True,
        if_dpo=False,
        half_weights_save_dir=f"GPT_weights_{VERSION}",
        exp_name=exp_name,
    )
    s1["pretrained_s1"] = f"{PM}/s1v3.ckpt"
    s1["train_semantic_path"] = f"{opt_dir}/6-name2semantic.tsv"
    s1["train_phoneme_path"] = f"{opt_dir}/2-name2text.txt"
    s1["output_dir"] = f"{opt_dir}/logs_s1_{VERSION}"
    (GSV / opt_dir / "logs_s1").mkdir(exist_ok=True)
    s1_tmp = tmp / f"tmp_s1_{voice}.yaml"
    s1_tmp.write_text(yaml.dump(s1, default_flow_style=False))
    _run("GPT_SoVITS/s1_train.py", {**base, "hz": "25hz"}, "--config_file", str(s1_tmp))


if __name__ == "__main__":
    args = sys.argv[1:]
    start = "prep"
    if "--from" in args:
        i = args.index("--from")
        start = args[i + 1]
        del args[i : i + 2]
    if len(args) != 1 or start not in ("prep", "sovits", "gpt"):
        sys.exit("사용: python train.py <voice1~voice5> [--from sovits|gpt]")
    main(args[0], start)

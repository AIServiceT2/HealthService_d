#!/bin/bash
set -euo pipefail
# GPT-SoVITS 설치 (공식 install.sh는 conda가 필요해 같은 단계를 uv 가상환경으로 실행). README 2절 참고
cd "$(dirname "$0")/work/GPT-SoVITS"
HF=https://huggingface.co/XXXXRT/GPT-SoVITS-Pretrained/resolve/main
echo "== venv"; [ -d .venv ] || uv venv -q --python 3.11 .venv
source .venv/bin/activate
echo "== torch"; uv pip install -q torch torchaudio torchcodec
echo "== extra-req"; uv pip install -q -r extra-req.txt --no-deps
echo "== requirements"; uv pip install -q -r requirements.txt
uv pip install -q resampy  # 추론(TTS.py)이 쓰지만 requirements.txt에 없음
echo "== pretrained"
if [ ! -d GPT_SoVITS/pretrained_models/gsv-v2final-pretrained ] && [ ! -f GPT_SoVITS/pretrained_models/s1v3.ckpt ]; then
  curl -sL --retry 5 -o pretrained_models.zip "$HF/pretrained_models.zip"
  unzip -q -o pretrained_models.zip -d GPT_SoVITS && rm -f pretrained_models.zip
fi
echo "== g2pw"
if [ ! -d GPT_SoVITS/text/G2PWModel ]; then
  curl -sL --retry 5 -o G2PWModel.zip "$HF/G2PWModel.zip"
  unzip -q -o G2PWModel.zip -d GPT_SoVITS/text && rm -f G2PWModel.zip
fi
echo "== nltk"
PY_PREFIX=$(python -c "import sys; print(sys.prefix)")
curl -sL --retry 5 -o nltk_data.zip "$HF/nltk_data.zip" && unzip -q -o nltk_data.zip -d "$PY_PREFIX" && rm -f nltk_data.zip
echo "== openjtalk"
PJ=$(python -c "import os, pyopenjtalk; print(os.path.dirname(pyopenjtalk.__file__))")
curl -sL --retry 5 -o oj.tar.gz "$HF/open_jtalk_dic_utf_8-1.11.tar.gz" && tar -xzf oj.tar.gz -C "$PJ" && rm -f oj.tar.gz
echo "== done"; ls GPT_SoVITS/pretrained_models; df -h ~ | tail -1

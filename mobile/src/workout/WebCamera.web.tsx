// 웹 미리보기(노트북 브라우저)용 카메라 + 자세 추정. 폰 경로(VisionCamera + fast-tflite)가 붙기 전까지
// 노트북에서 실제로 운동해 보며 화면·제출 흐름을 확인하기 위한 것이다. 폰 앱에는 들어가지 않는다 (WebCamera.tsx).
// - 카메라: 브라우저 getUserMedia (전면). 영상은 화면에만 그리고 저장·전송하지 않는다 (03 R11).
// - 자세 모델: MoveNet SinglePose Lightning v4 (TensorFlow.js, WebGL). 모델 파일은 처음 열 때 TF Hub에서 받는다.
// - 출력: MoveNet 17점, 얼굴(0~4)은 null로 지운다 (backlog US-01, DATA-MODEL pose_chunk).
// - 화면은 거울처럼 좌우 반전해 보여 주지만, 보내는 좌표는 반전하지 않은 원본 방향이다 (mirrored=false).
import { useEffect, useRef } from 'react';
import * as tf from '@tensorflow/tfjs-core';
import '@tensorflow/tfjs-backend-webgl';
import { loadGraphModel, type GraphModel } from '@tensorflow/tfjs-converter';
import type { Keypoint } from '../api/game';
import { MOVENET_FACE_INDEXES } from '../game/rules';
import type { WebCameraProps } from './webCameraTypes';

export const WEB_CAMERA_SUPPORTED = true;

const MODEL_URL = 'https://tfhub.dev/google/tfjs-model/movenet/singlepose/lightning/4';
const INPUT = 192; // Lightning 입력 크기
// 관절선 (MoveNet 몸통·팔·다리). 얼굴은 그리지 않는다
const BONES: [number, number][] = [
  [5, 6], [5, 7], [7, 9], [6, 8], [8, 10], [5, 11], [6, 12], [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
];
const DRAW_MIN_SCORE = 0.3;

let modelPromise: Promise<GraphModel> | null = null;
function loadModel(): Promise<GraphModel> {
  if (!modelPromise) {
    modelPromise = (async () => {
      await tf.setBackend('webgl');
      await tf.ready();
      return loadGraphModel(MODEL_URL, { fromTFHub: true });
    })().catch((e) => { modelPromise = null; throw e; });
  }
  return modelPromise;
}

const round4 = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 10000) / 10000;

/** 영상 한 장 → 17점 (얼굴 null). 정사각형으로 여백을 채워 비율을 유지한 뒤 192×192로 줄인다 */
async function estimate(model: GraphModel, video: HTMLVideoElement): Promise<Keypoint[]> {
  const w = video.videoWidth; const h = video.videoHeight;
  const size = Math.max(w, h);
  const padX = Math.floor((size - w) / 2); const padY = Math.floor((size - h) / 2);
  const out = tf.tidy(() => {
    const img = tf.browser.fromPixels(video);
    const padded = tf.pad(img, [[padY, size - h - padY], [padX, size - w - padX], [0, 0]]);
    const input = tf.expandDims(tf.cast(tf.image.resizeBilinear(padded, [INPUT, INPUT]), 'int32'), 0);
    return model.execute(input) as tf.Tensor; // [1, 1, 17, 3] = (y, x, score), 입력 정사각형 기준 0~1
  });
  const data = await out.data();
  out.dispose();
  const kp: Keypoint[] = [];
  for (let i = 0; i < 17; i += 1) {
    if (MOVENET_FACE_INDEXES.includes(i)) { kp.push(null); continue; }
    const y = (data[i * 3] * size - padY) / h;
    const x = (data[i * 3 + 1] * size - padX) / w;
    kp.push([round4(x), round4(y), round4(data[i * 3 + 2])]);
  }
  return kp;
}

function draw(canvas: HTMLCanvasElement, kp: Keypoint[]) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { width: W, height: H } = canvas;
  ctx.clearRect(0, 0, W, H);
  ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.strokeStyle = '#B9FD50';
  for (const [a, b] of BONES) {
    const p = kp[a]; const q = kp[b];
    if (!p || !q || p[2] < DRAW_MIN_SCORE || q[2] < DRAW_MIN_SCORE) continue;
    ctx.beginPath(); ctx.moveTo(p[0] * W, p[1] * H); ctx.lineTo(q[0] * W, q[1] * H); ctx.stroke();
  }
  ctx.fillStyle = '#FFFFFF';
  kp.forEach((p) => {
    if (!p || p[2] < DRAW_MIN_SCORE) return;
    ctx.beginPath(); ctx.arc(p[0] * W, p[1] * H, 5, 0, Math.PI * 2); ctx.fill();
  });
}

export function WebCamera({ running, width, height, onFrame, onStatus }: WebCameraProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const runningRef = useRef(running);
  runningRef.current = running;
  const onFrameRef = useRef(onFrame);
  onFrameRef.current = onFrame;
  const onStatusRef = useRef(onStatus);
  onStatusRef.current = onStatus;

  useEffect(() => {
    let alive = true;
    let stream: MediaStream | null = null;
    let raf = 0;
    let busy = false;
    let reported = false;
    onStatusRef.current('loading');

    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) { onStatusRef.current('unavailable'); return; }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false,
        });
      } catch (e) {
        const name = (e as { name?: string })?.name;
        onStatusRef.current(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'unavailable');
        return;
      }
      if (!alive) { stream.getTracks().forEach((t) => t.stop()); return; }
      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      await video.play().catch(() => undefined);

      let model: GraphModel;
      try { model = await loadModel(); } catch { if (alive) onStatusRef.current('modelFailed'); return; }
      if (!alive) return;

      const tick = async () => {
        if (!alive) return;
        raf = requestAnimationFrame(() => void tick());
        if (busy || video.readyState < 2 || video.videoWidth === 0) return;
        busy = true;
        try {
          const kp = await estimate(model, video);
          if (!alive) return;
          if (!reported) { reported = true; onStatusRef.current('ready'); }
          const canvas = canvasRef.current;
          if (canvas) {
            if (canvas.width !== video.videoWidth) { canvas.width = video.videoWidth; canvas.height = video.videoHeight; }
            draw(canvas, kp);
          }
          if (runningRef.current) onFrameRef.current({ t: Date.now(), kp }, { width: video.videoWidth, height: video.videoHeight });
        } catch {
          // 한 프레임 실패는 건너뛴다
        } finally { busy = false; }
      };
      void tick();
    })();

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const layer = { position: 'absolute' as const, left: 0, top: 0, width: '100%', height: '100%', objectFit: 'contain' as const, transform: 'scaleX(-1)' };
  return (
    <div style={{ position: 'relative', width, height, borderRadius: 16, overflow: 'hidden', backgroundColor: '#000' }}>
      <video ref={videoRef} muted playsInline aria-label="카메라 미리보기. 영상은 저장하거나 보내지 않습니다" style={layer} />
      <canvas ref={canvasRef} aria-hidden style={layer} />
    </div>
  );
}

// 폰(Android·iOS)용 카메라 + 자세 추정 (2026-12-07). 웹은 같은 이름의 WebCamera.web.tsx 가 대신 쓰인다 (Metro 플랫폼 확장자).
// 파일·컴포넌트 이름(WebCamera)은 웹용으로 먼저 만들 때 붙인 것이다. 이름 바꾸기는 팀 규칙대로 다른 PR로 한다.
// - 카메라: react-native-vision-camera v5, 전면. 영상은 화면에만 보이고 저장·전송하지 않는다 (03 R11).
// - 자세 모델: MoveNet SinglePose Lightning v4 (TFLite float16, assets/models/), react-native-fast-tflite. 웹과 같은 모델.
// - 프레임 → RGB 픽셀 → 정사각형 여백 + 192×192로 줄임 → 모델 → 17점. 얼굴(0~4)은 null로 지운다 (backlog US-01).
// - 보내는 좌표는 반전하지 않은 원본 방향(mirrored=false)이라 카메라 출력 반전을 끄고(mirrorMode 'off'),
//   화면에만 거울처럼 좌우를 뒤집어 보여 준다 (웹과 같음).
// - 이 기능은 개발 빌드(expo-dev-client)에서만 된다. Expo Go에는 이 네이티브 모듈이 없어 불러오기가 실패하므로
//   WEB_CAMERA_SUPPORTED=false가 되고, 운동 화면은 '개발 빌드에서만 카메라가 돼요' 안내를 보여 준다.
// [확인 필요] 실제 폰에서 빌드·실행해 보지 않았다 (이 Mac에 Android SDK 없음, 2026-12-07).
import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import type { Keypoint } from '../api/game';
import type { WebCameraProps } from './webCameraTypes';

/* eslint-disable @typescript-eslint/no-require-imports */
type VisionCameraModule = typeof import('react-native-vision-camera');
type TfliteModule = typeof import('react-native-fast-tflite');
type WorkletsModule = typeof import('react-native-worklets');
let VC: VisionCameraModule | null = null;
let TF: TfliteModule | null = null;
let WK: WorkletsModule | null = null;
try {
  VC = require('react-native-vision-camera') as VisionCameraModule;
  require('react-native-vision-camera-worklets'); // useFrameOutput이 찾아 쓰는 프레임 처리 스레드
  TF = require('react-native-fast-tflite') as TfliteModule;
  WK = require('react-native-worklets') as WorkletsModule;
} catch {
  // Expo Go 등 네이티브 모듈이 없는 앱
  VC = null; TF = null; WK = null;
}
/* eslint-enable @typescript-eslint/no-require-imports */

export const WEB_CAMERA_SUPPORTED = VC != null && TF != null && WK != null;

const MODEL = require('../../assets/models/movenet-singlepose-lightning-f16-4.tflite'); // eslint-disable-line @typescript-eslint/no-require-imports
const INPUT = 192; // Lightning 입력 크기 (uint8 [1,192,192,3]), 출력 float32 [1,1,17,3] = (y, x, score)
const BONES: [number, number][] = [
  [5, 6], [5, 7], [7, 9], [6, 8], [8, 10], [5, 11], [6, 12], [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
];
const DRAW_MIN_SCORE = 0.3;

export function WebCamera(props: WebCameraProps) {
  if (!WEB_CAMERA_SUPPORTED) return null;
  return <NativePoseCamera {...props} />;
}

function NativePoseCamera({ running, width, height, onFrame, onStatus }: WebCameraProps) {
  const vc = VC!; const tf = TF!; const wk = WK!;
  const permission = vc.useCameraPermission();
  const device = vc.useCameraDevice('front');
  const plugin = tf.useTensorflowModel(MODEL, []);
  const model = plugin.state === 'loaded' ? plugin.model : undefined;
  const [kp, setKp] = useState<Keypoint[] | null>(null);

  const runningRef = useRef(running); runningRef.current = running;
  const onFrameRef = useRef(onFrame); onFrameRef.current = onFrame;
  const onStatusRef = useRef(onStatus); onStatusRef.current = onStatus;
  const reported = useRef<string | null>(null);
  const report = (s: Parameters<WebCameraProps['onStatus']>[0]) => {
    if (reported.current === s) return;
    reported.current = s; onStatusRef.current(s);
  };

  // 권한 → 카메라 → 모델 순서로 상태를 알린다
  useEffect(() => {
    if (permission.status === 'not-determined') { report('loading'); void permission.requestPermission(); return; }
    if (!permission.hasPermission) { report('denied'); return; }
    if (!device) { report('unavailable'); return; }
    if (plugin.state === 'error') { report('modelFailed'); return; }
    if (plugin.state === 'loading') report('loading');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [permission.status, permission.hasPermission, device, plugin.state]);

  // 프레임 처리 스레드(worklet)에서 JS로 결과를 넘긴다. 첫 결과가 오면 'ready'
  const deliver = useMemo(() => (points: Keypoint[], w: number, h: number) => {
    if (reported.current !== 'ready') { reported.current = 'ready'; onStatusRef.current('ready'); }
    setKp(points);
    if (runningRef.current) onFrameRef.current({ t: Date.now(), kp: points }, { width: w, height: h });
  }, []);

  const frameOutput = vc.useFrameOutput({
    targetResolution: { width: 480, height: 640 },
    pixelFormat: 'rgb',
    enablePhysicalBufferRotation: true, // 세로 화면 그대로(orientation 'up') 받는다
    dropFramesWhileBusy: true,
    onFrame(frame) {
      'worklet';
      try {
        if (model == null || !frame.isValid || !frame.hasPixelBuffer) return;
        const w = frame.width; const h = frame.height; const stride = frame.bytesPerRow;
        const fmt = frame.pixelFormat;
        // 픽셀 한 개의 바이트 수와 R·G·B 위치. BGRA(iOS)·RGBA·RGB(X)
        const bpp = fmt === 'rgb-rgb-8-bit' ? Math.max(3, Math.round(stride / w)) : 4;
        const rI = fmt === 'rgb-bgra-8-bit' ? 2 : 0; const bI = fmt === 'rgb-bgra-8-bit' ? 0 : 2;
        const src = new Uint8Array(frame.getPixelBuffer());
        // 비율을 유지하려고 긴 변 기준 정사각형에 여백(검정)을 두고 192×192로 줄인다 (웹 estimate와 같음, 최근접 표본)
        const size = Math.max(w, h);
        const padX = Math.floor((size - w) / 2); const padY = Math.floor((size - h) / 2);
        const input = new Uint8Array(INPUT * INPUT * 3);
        const step = size / INPUT;
        for (let y = 0; y < INPUT; y += 1) {
          const sy = Math.floor((y + 0.5) * step) - padY;
          if (sy < 0 || sy >= h) continue;
          for (let x = 0; x < INPUT; x += 1) {
            const sx = Math.floor((x + 0.5) * step) - padX;
            if (sx < 0 || sx >= w) continue;
            const s = sy * stride + sx * bpp; const d = (y * INPUT + x) * 3;
            input[d] = src[s + rI]; input[d + 1] = src[s + 1]; input[d + 2] = src[s + bI];
          }
        }
        const out = new Float32Array(model.runSync([input.buffer])[0]);
        // 얼굴(0~4, MOVENET_FACE_INDEXES) 제거·좌표 변환. 웹 estimate와 같은 계산 (worklet 안이라 여기 직접 적는다)
        const points: ([number, number, number] | null)[] = [];
        const r4 = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 10000) / 10000;
        for (let i = 0; i < 17; i += 1) {
          if (i <= 4) { points.push(null); continue; }
          points.push([r4((out[i * 3 + 1] * size - padX) / w), r4((out[i * 3] * size - padY) / h), r4(out[i * 3 + 2])]);
        }
        wk.scheduleOnRN(deliver, points, w, h);
      } catch {
        // 한 프레임 실패는 건너뛴다
      } finally {
        frame.dispose();
      }
    },
  });

  if (!permission.hasPermission || !device) {
    return <View style={{ width, height, borderRadius: 16, backgroundColor: '#000' }} />;
  }
  return (
    <View style={{ width, height, borderRadius: 16, overflow: 'hidden', backgroundColor: '#000', transform: [{ scaleX: -1 }] }}>
      <vc.Camera
        style={{ position: 'absolute', left: 0, top: 0, width, height }}
        device={device}
        isActive
        mirrorMode="off"
        resizeMode="contain"
        outputs={[frameOutput]}
        onError={() => report('unavailable')}
      />
      {kp && <Skeleton kp={kp} width={width} height={height} />}
    </View>
  );
}

/** 관절선 겹쳐 그리기. 미리보기가 'contain'이라 영상 비율(세로 3:4)에 맞춰 위치를 잡는다 */
function Skeleton({ kp, width, height }: { kp: Keypoint[]; width: number; height: number }) {
  const aspect = 3 / 4; // targetResolution 480×640
  const vw = Math.min(width, height * aspect); const vh = vw / aspect;
  const ox = (width - vw) / 2; const oy = (height - vh) / 2;
  const P = (p: [number, number, number]) => [ox + p[0] * vw, oy + p[1] * vh] as const;
  const ok = (p: Keypoint): p is [number, number, number] => !!p && p[2] >= DRAW_MIN_SCORE;
  return (
    <Svg width={width} height={height} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
      {BONES.map(([a, b]) => {
        const p = kp[a]; const q = kp[b];
        if (!ok(p) || !ok(q)) return null;
        const [x1, y1] = P(p); const [x2, y2] = P(q);
        return <Line key={`${a}-${b}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#B9FD50" strokeWidth={4} strokeLinecap="round" />;
      })}
      {kp.map((p, i) => {
        if (!ok(p)) return null;
        const [x, y] = P(p);
        return <Circle key={i} cx={x} cy={y} r={5} fill="#FFFFFF" />;
      })}
    </Svg>
  );
}

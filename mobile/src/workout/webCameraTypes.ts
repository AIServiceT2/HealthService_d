// 카메라 + 자세 추정 컴포넌트의 공통 타입. 폰(WebCamera.tsx, VisionCamera + fast-tflite)과 웹(WebCamera.web.tsx)이 같이 쓴다.
import type { Frame } from '../api/game';

/** loading: 카메라·모델 준비 중 / ready: 프레임이 들어옴 / denied: 권한 거부 / unavailable: 카메라 없음 / modelFailed: 자세 모델을 못 받음 */
export type WebCameraStatus = 'loading' | 'ready' | 'denied' | 'unavailable' | 'modelFailed';

export type WebCameraInfo = { width: number; height: number };

export type WebCameraProps = {
  /** true일 때만 자세를 추정해 onFrame으로 넘긴다 (운동 중·다시 하기 중) */
  running: boolean;
  width: number;
  height: number;
  /** 얼굴 자리(0~4)를 null로 지운 MoveNet 17점 프레임. 좌표는 영상 기준 0~1, 반전하지 않은 원본 방향 */
  onFrame: (frame: Frame, info: WebCameraInfo) => void;
  onStatus: (status: WebCameraStatus) => void;
};

/** 웹 자세 모델 이름. 서버 AI 엔진은 'movenet' 접두어로 MoveNet 어댑터를 고른다 (ai rep_engine/adapters.py) */
export const WEB_POSE_MODEL_VERSION = 'movenet-lightning@4-tfjs-web';

/** 폰 자세 모델 이름 (react-native-fast-tflite, assets/models/movenet-singlepose-lightning-f16-4.tflite). 'movenet' 접두어 = MoveNet 어댑터 */
export const NATIVE_POSE_MODEL_VERSION = 'movenet-lightning@4-tflite-f16';

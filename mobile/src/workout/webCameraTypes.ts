// 웹 미리보기(노트북) 카메라 컴포넌트의 공통 타입. 폰(WebCamera.tsx)과 웹(WebCamera.web.tsx)이 같이 쓴다.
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

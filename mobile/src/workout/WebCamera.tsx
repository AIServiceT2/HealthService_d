// 폰(Android·iOS)용 자리. 폰 카메라·자세 인식(VisionCamera + fast-tflite)은 아직 연결 전이라 아무것도 그리지 않는다.
// 웹 미리보기에서는 같은 이름의 WebCamera.web.tsx 가 대신 쓰인다 (Metro 플랫폼 확장자).
// 이 파일을 따로 둔 이유: TensorFlow.js를 폰 번들에 넣지 않기 위해.
import type { WebCameraProps } from './webCameraTypes';

export const WEB_CAMERA_SUPPORTED = false;

export function WebCamera(_props: WebCameraProps) {
  return null;
}

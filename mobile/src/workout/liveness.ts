// 시작 전 무작위 동작 확인(손 들기)을 앱에서 판정한다 (웹 카메라, 2026-12-07).
// 서버 AI가 업로드된 관절 좌표로 같은 규칙을 다시 확인하므로 새 규칙을 만들지 않고 그대로 옮겼다.
// - 규칙: ai/rep_engine/liveness.py, 기준값: ai/config/catalog/cat_2026-11-01.yaml liveness 절, features.min_visibility
// - 머리 높이 = 어깨 중점 y − 0.9 × 어깨 너비 (얼굴 좌표를 쓰지 않으므로 어깨로 추정)
// - 손을 들었다 = 손목 y < 머리 높이 − 0.2 × 어깨 너비 (픽셀, y는 아래로 증가)
// - 1초(1000ms) 끊김 없이 유지하면 통과. 어깨 너비를 쓰므로 카메라를 정면으로 봐야 한다
// 좌표는 반전하지 않은 원본 방향이라 '왼손'은 사람의 왼손이다 (MoveNet 5·7·9 = 왼쪽 어깨·팔꿈치·손목).
import type { Frame } from '../api/game';

export const LIVENESS_CFG = {
  handAboveHeadMargin: 0.2,
  headHeightRatio: 0.9,
  holdMs: 1000,
  minVisibility: 0.5,
} as const;

export type LivenessAction = 'RAISE_LEFT_HAND' | 'RAISE_RIGHT_HAND' | 'RAISE_BOTH_HANDS' | string;

const L_SHOULDER = 5; const R_SHOULDER = 6; const L_WRIST = 9; const R_WRIST = 10;

/** [왼손 듦, 오른손 듦]. 어깨가 안 보이면 null (판정할 수 없는 프레임) */
export function handsRaised(frame: Frame, width: number, height: number): [boolean, boolean] | null {
  const c = LIVENESS_CFG;
  const ls = frame.kp[L_SHOULDER]; const rs = frame.kp[R_SHOULDER];
  if (!ls || !rs || ls[2] < c.minVisibility || rs[2] < c.minVisibility) return null;
  const shoulderW = Math.hypot((ls[0] - rs[0]) * width, (ls[1] - rs[1]) * height);
  if (shoulderW === 0) return null;
  const headY = ((ls[1] + rs[1]) / 2) * height - c.headHeightRatio * shoulderW;
  const limitY = headY - c.handAboveHeadMargin * shoulderW;
  const up = (i: number) => { const w = frame.kp[i]; return !!w && w[2] >= c.minVisibility && w[1] * height < limitY; };
  return [up(L_WRIST), up(R_WRIST)];
}

export type LivenessState = 'noShoulders' | 'waiting' | 'holding' | 'passed';

/** 프레임을 시각 순서대로 넣는다. 지시한 손을 1초 유지하면 'passed' */
export class LivenessWatcher {
  private holdStart: number | null = null;
  passed = false;
  constructor(private action: LivenessAction) {}

  update(frame: Frame, width: number, height: number): LivenessState {
    if (this.passed) return 'passed';
    const raised = handsRaised(frame, width, height);
    if (!raised) { this.holdStart = null; return 'noShoulders'; }
    const [left, right] = raised;
    const ok = this.action === 'RAISE_LEFT_HAND' ? left : this.action === 'RAISE_RIGHT_HAND' ? right : left && right;
    if (!ok) { this.holdStart = null; return 'waiting'; }
    this.holdStart ??= frame.t;
    if (frame.t - this.holdStart >= LIVENESS_CFG.holdMs) { this.passed = true; return 'passed'; }
    return 'holding';
  }
}

/** 동작 확인 화면 안내 문구 */
export function livenessHint(state: LivenessState | null): { text: string; ok: boolean } {
  switch (state) {
    case 'noShoulders': return { text: '어깨가 안 보여요 · 카메라를 정면으로 보고 상체가 다 보이게 서 주세요', ok: false };
    case 'waiting': return { text: '손을 머리보다 더 높이 들어 주세요', ok: false };
    case 'holding': return { text: '좋아요, 그대로 1초만 유지해 주세요', ok: true };
    case 'passed': return { text: '확인됐어요! 이제 옆으로 서서 스쿼트를 시작하세요', ok: true };
    default: return { text: '카메라와 자세 모델을 준비하는 중', ok: true };
  }
}

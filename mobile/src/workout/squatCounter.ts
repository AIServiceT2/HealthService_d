// 스쿼트 렙 판정 (앱 화면 표시용). 서버 재계산(ai/rep_engine)과 같은 규칙·기준값을 옮긴 것이다.
// - 기준값: ai/config/catalog/cat_2026-12-07d.yaml (서버 CATALOG_VERSION과 같은 버전) squat 절
//   (2026-12-07: 인정 깊이 100° → 110° → 120°. 가시도는 앱이 MoveNet이라 서버의 movenet 덮어쓰기 값 0.2를 씀
//    — model_overrides.movenet.features.min_visibility. 전에는 0.5라 서버보다 다리를 자주 놓쳤다)
// - 특징: ai/rep_engine/features/extractor.py (엉덩이–무릎–발목 내각, 보이는 다리 평균, One Euro 필터)
// - 상태 머신: ai/rep_engine/counters/squat.py (STANDING → DESCENDING → ASCENDING, WAIT_STAND)
// 서버가 같은 프레임으로 다시 세므로 앱 값이 서버보다 크면 제출이 거절된다(SERVER_RECOUNT_MISMATCH).
// 그래서 새 규칙을 만들지 않고 그대로 옮겼다. 이 카탈로그는 스쿼트 자세 확인(posture)이 없고
// depth_mode가 angle이라 엉덩이 내려간 비율(hip_drop)은 쓰지 않는다.
// 화면 없이 테스트할 수 있게 순수 함수·클래스로만 둔다.
import type { Frame } from '../api/game';

export const SQUAT_CATALOG_VERSION = 'cat_2026-12-07d';

export const SQUAT_CFG = {
  minVisibility: 0.2,
  oneEuro: { minCutoff: 1.0, beta: 0.05, dCutoff: 1.0 },
  filterResetGapMs: 500,
  descentStartAngle: 160,
  attemptAngle: 145,
  depthAcceptAngle: 120,
  standAngle: 160,
  bottomHysteresisDeg: 8,
  minRepMs: 800,
  minDescentMs: 300,
  maxRepMs: 10000,
  maxInvalidRatioInRep: 0.2,
  maxGapInRepMs: 1000,
} as const;

export type SquatReason = 'OUT_OF_FRAME' | 'TOO_FAST' | 'SHALLOW_DEPTH';
export type SquatRep = { index: number; startT: number; bottomT: number; endT: number; accepted: boolean; reason: SquatReason | null; minKneeAngle: number };

// MoveNet 17점 다리 인덱스 (엉덩이, 무릎, 발목): 왼쪽, 오른쪽
const LEGS: [number, number, number][] = [[11, 13, 15], [12, 14, 16]];

/** 점 b에서 a–b–c 내각(도). 길이 0인 변이 있으면 null (geometry.py angle_deg) */
export function angleDeg(a: [number, number], b: [number, number], c: [number, number]): number | null {
  const v1 = [a[0] - b[0], a[1] - b[1]];
  const v2 = [c[0] - b[0], c[1] - b[1]];
  const n1 = Math.hypot(v1[0], v1[1]);
  const n2 = Math.hypot(v2[0], v2[1]);
  if (n1 === 0 || n2 === 0) return null;
  const cos = Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / (n1 * n2)));
  return (Math.acos(cos) * 180) / Math.PI;
}

/** 보이는 다리(세 관절 모두 가시도 기준 이상)의 무릎 내각 평균. 좌표는 0~1 비율이라 영상 크기를 곱해 잰다 */
export function rawKneeAngle(frame: Frame, width: number, height: number, minVis = SQUAT_CFG.minVisibility): number | null {
  const angles: number[] = [];
  for (const [hi, ki, ai] of LEGS) {
    const h = frame.kp[hi]; const k = frame.kp[ki]; const a = frame.kp[ai];
    if (!h || !k || !a || h[2] < minVis || k[2] < minVis || a[2] < minVis) continue;
    const ang = angleDeg([h[0] * width, h[1] * height], [k[0] * width, k[1] * height], [a[0] * width, a[1] * height]);
    if (ang != null) angles.push(ang);
  }
  return angles.length ? angles.reduce((s, v) => s + v, 0) / angles.length : null;
}

/** One Euro 필터 (filters.py와 같은 식) */
class OneEuro {
  private x: number | null = null;
  private dx = 0;
  private tMs: number | null = null;
  constructor(private minCutoff: number, private beta: number, private dCutoff: number) {}
  reset() { this.x = null; this.dx = 0; this.tMs = null; }
  apply(value: number, tMs: number): number {
    if (this.x == null || this.tMs == null) { this.x = value; this.dx = 0; this.tMs = tMs; return value; }
    if (tMs <= this.tMs) return this.x;
    const dt = (tMs - this.tMs) / 1000;
    const alpha = (cutoff: number) => 1 / (1 + 1 / (2 * Math.PI * cutoff) / dt);
    const aD = alpha(this.dCutoff);
    this.dx = aD * ((value - this.x) / dt) + (1 - aD) * this.dx;
    const a = alpha(this.minCutoff + this.beta * Math.abs(this.dx));
    this.x = a * value + (1 - a) * this.x;
    this.tMs = tMs;
    return this.x;
  }
}

type State = 'STANDING' | 'DESCENDING' | 'ASCENDING' | 'WAIT_STAND';

/** 프레임을 시각 순서대로 넣으면 끝난 렙을 돌려준다 */
export class SquatCounter {
  private cfg = SQUAT_CFG;
  private filter = new OneEuro(SQUAT_CFG.oneEuro.minCutoff, SQUAT_CFG.oneEuro.beta, SQUAT_CFG.oneEuro.dCutoff);
  private lastFeatureT: number | null = null;
  state: State = 'STANDING';
  /** 마지막으로 잰 (필터 적용) 무릎 각도. 화면 표시용 */
  angle: number | null = null;
  private index = 0;
  private startT = 0;
  private minAngle = 0;
  private minT = 0;
  private nTotal = 0;
  private nInvalid = 0;
  private lastValidT = 0;
  private pendingOof = false;

  constructor(private width: number, private height: number) {}

  /** 영상 크기가 바뀌면 (카메라 재시작) 새 크기로 잰다 */
  setSize(width: number, height: number) { this.width = width; this.height = height; }

  private feature(frame: Frame): number | null {
    const raw = rawKneeAngle(frame, this.width, this.height);
    if (raw == null) return null;
    if (this.lastFeatureT != null && frame.t - this.lastFeatureT >= this.cfg.filterResetGapMs) this.filter.reset();
    this.lastFeatureT = frame.t;
    return this.filter.apply(raw, frame.t);
  }

  private begin(t: number, angle: number) {
    this.state = 'DESCENDING';
    this.startT = t; this.minAngle = angle; this.minT = t;
    this.nTotal = 1; this.nInvalid = 0; this.lastValidT = t;
  }

  private close(endT: number, outOfFrame: boolean, requireAttempt = true): SquatRep[] {
    const c = this.cfg;
    if (requireAttempt && this.minAngle >= c.attemptAngle) return [];
    const invalidRatio = this.nTotal ? this.nInvalid / this.nTotal : 0;
    let reason: SquatReason | null = null;
    if (outOfFrame || invalidRatio > c.maxInvalidRatioInRep) reason = 'OUT_OF_FRAME';
    else if (endT - this.startT < c.minRepMs || this.minT - this.startT < c.minDescentMs) reason = 'TOO_FAST';
    else if (this.minAngle > c.depthAcceptAngle) reason = 'SHALLOW_DEPTH';
    this.index += 1;
    return [{ index: this.index, startT: this.startT, bottomT: this.minT, endT, accepted: reason == null, reason, minKneeAngle: this.minAngle }];
  }

  update(frame: Frame): SquatRep[] {
    const c = this.cfg;
    const angle = this.feature(frame);
    if (angle != null) this.angle = angle;
    const t = frame.t;

    if (this.state === 'STANDING') {
      if (angle != null && angle < c.descentStartAngle) this.begin(t, angle);
      return [];
    }
    if (this.state === 'WAIT_STAND') {
      let events: SquatRep[] = [];
      if (angle != null && this.pendingOof) {
        this.pendingOof = false;
        if (angle < c.attemptAngle) events = this.close(this.lastValidT, true, false);
      }
      if (angle != null && angle >= c.standAngle) this.state = 'STANDING';
      return events;
    }

    this.nTotal += 1;
    if (angle == null) {
      this.nInvalid += 1;
      if (t - this.lastValidT > c.maxGapInRepMs) {
        this.state = 'WAIT_STAND';
        this.pendingOof = this.minAngle >= c.attemptAngle;
        return this.close(this.lastValidT, true);
      }
      return [];
    }
    if (t - this.startT > c.maxRepMs) { this.state = 'WAIT_STAND'; this.pendingOof = false; return []; }
    this.lastValidT = t;

    if (angle >= c.standAngle) { this.state = 'STANDING'; return this.close(t, false); }
    if (this.state === 'DESCENDING') {
      if (angle < this.minAngle) { this.minAngle = angle; this.minT = t; }
      else if (angle >= this.minAngle + c.bottomHysteresisDeg) this.state = 'ASCENDING';
    } else if (angle < this.minAngle) {
      this.minAngle = angle; this.minT = t; this.state = 'DESCENDING';
    }
    return [];
  }
}

/** 미인정 사유 → 화면 문구 */
export const SQUAT_REASON_TEXT: Record<SquatReason, string> = {
  OUT_OF_FRAME: '몸 전체가 화면에 보이게 서기',
  TOO_FAST: '조금 더 천천히',
  SHALLOW_DEPTH: '더 깊이 앉기',
};

/** 웹 카메라 아래 실시간 안내 (2026-12-07). 왜 안 세지는지 바로 보이게: 다리가 안 보임 / 무릎 각도와 인정 기준.
 *  visible=false면 엉덩이·무릎·발목이 가시도 기준(0.2) 이상으로 안 보이는 프레임 */
export function squatHint(visible: boolean, angle: number | null): { text: string; ok: boolean } {
  const c = SQUAT_CFG;
  if (!visible || angle == null) return { text: '다리가 다 안 보여요 · 뒤로 물러나 발목까지 보이게 옆으로 서 주세요', ok: false };
  const a = Math.round(angle);
  if (angle <= c.depthAcceptAngle) return { text: `무릎 ${a}° · 충분히 앉았어요, 이제 일어나세요`, ok: true };
  if (angle < c.standAngle) return { text: `무릎 ${a}° · 더 앉아 주세요 (${c.depthAcceptAngle}° 이하면 인정)`, ok: true };
  return { text: `무릎 ${a}° · 서 있음 · ${c.depthAcceptAngle}° 이하까지 앉았다 일어나면 1회`, ok: true };
}

// 시작 전 무작위 동작 확인(손 들기) 앱 판정 (backlog US-03: 무작위 동작 확인을 통과해야 자동 승인, src/workout/liveness.ts)
// 기준값은 서버 AI와 같은 ai/config/catalog/cat_2026-11-01.yaml liveness 절을 옮긴 것이다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Frame, Keypoint } from '../src/api/game';
import { LivenessWatcher, handsRaised, livenessHint } from '../src/workout/liveness';

const W = 640; const H = 480;

/** 정면 자세. 어깨 y=0.4, 어깨 너비 0.2(=128px). leftUp·rightUp이면 그 손목을 머리 위(y=0.05)로 */
function pose(t: number, leftUp: boolean, rightUp: boolean, vis = 0.9): Frame {
  const kp: Keypoint[] = Array.from({ length: 17 }, (_, i) => (i <= 4 ? null : [0.5, 0.7, vis]));
  kp[5] = [0.6, 0.4, vis]; kp[6] = [0.4, 0.4, vis]; // 왼쪽 어깨는 화면 오른쪽 (반전 안 한 원본)
  kp[9] = leftUp ? [0.62, 0.05, vis] : [0.62, 0.6, vis];
  kp[10] = rightUp ? [0.38, 0.05, vis] : [0.38, 0.6, vis];
  return { t, kp };
}

test('US-03 손목이 머리 높이(어깨로 추정)보다 충분히 위에 있어야 손을 든 것이다', () => {
  assert.deepEqual(handsRaised(pose(0, true, false), W, H), [true, false]);
  assert.deepEqual(handsRaised(pose(0, false, true), W, H), [false, true]);
  // 어깨 위 조금(머리 높이 아래)은 든 것이 아니다: 어깨 y 192px, 너비 128px → 기준 y = 192 − 0.9×128 − 0.2×128 = 51.2px
  const f = pose(0, false, false);
  f.kp[9] = [0.62, 60 / H, 0.9];
  assert.deepEqual(handsRaised(f, W, H), [false, false]);
  f.kp[9] = [0.62, 50 / H, 0.9];
  assert.deepEqual(handsRaised(f, W, H), [true, false]);
});

test('US-03 어깨가 안 보이면 판정할 수 없다', () => {
  assert.equal(handsRaised(pose(0, true, true, 0.3), W, H), null);
});

test('US-03 지시한 손을 1초 유지하면 통과, 중간에 내리면 처음부터', () => {
  const w = new LivenessWatcher('RAISE_LEFT_HAND');
  assert.equal(w.update(pose(0, true, false), W, H), 'holding');
  assert.equal(w.update(pose(600, true, false), W, H), 'holding');
  assert.equal(w.update(pose(700, false, false), W, H), 'waiting'); // 내림 → 다시
  assert.equal(w.update(pose(800, true, false), W, H), 'holding');
  assert.equal(w.update(pose(1700, true, false), W, H), 'holding');
  assert.equal(w.update(pose(1800, true, false), W, H), 'passed');
  assert.equal(w.passed, true);
});

test('US-03 다른 손을 들면 통과하지 않는다, 양손 지시는 양손 모두', () => {
  const wrong = new LivenessWatcher('RAISE_LEFT_HAND');
  for (let t = 0; t <= 2000; t += 100) assert.notEqual(wrong.update(pose(t, false, true), W, H), 'passed');
  const both = new LivenessWatcher('RAISE_BOTH_HANDS');
  assert.equal(both.update(pose(0, true, false), W, H), 'waiting');
  both.update(pose(100, true, true), W, H);
  assert.equal(both.update(pose(1100, true, true), W, H), 'passed');
});

test('US-03 안내 문구: 어깨가 안 보이면 정면으로, 통과하면 옆으로 서서 스쿼트', () => {
  assert.match(livenessHint('noShoulders').text, /정면/);
  assert.equal(livenessHint('waiting').ok, false);
  assert.match(livenessHint('passed').text, /옆으로/);
});

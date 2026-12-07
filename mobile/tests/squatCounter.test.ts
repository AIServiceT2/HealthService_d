// 앱의 스쿼트 렙 판정 (backlog US-01: 가동범위 기준에 못 미친 렙은 미인정, src/workout/squatCounter.ts)
// 기준값은 서버 재계산과 같은 ai/config/catalog/cat_2026-11-01.yaml 을 옮긴 것이다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Frame, Keypoint } from '../src/api/game';
import { SquatCounter, angleDeg, rawKneeAngle, squatHint, type SquatRep } from '../src/workout/squatCounter';

const SIZE = 1000;

/** 무릎 내각이 angle(도)인 옆모습 프레임. 얼굴 자리는 null */
function legFrame(t: number, angle: number, vis = 0.9): Frame {
  const rad = (angle * Math.PI) / 180;
  const hip: [number, number] = [0.5, 0.4];
  const knee: [number, number] = [0.5, 0.6];
  const ankle: [number, number] = [knee[0] + 0.2 * Math.sin(rad), knee[1] - 0.2 * Math.cos(rad)];
  const kp: Keypoint[] = Array.from({ length: 17 }, (_, i) => (i <= 4 ? null : [0.5, 0.3, vis]));
  for (const [h, k, a] of [[11, 13, 15], [12, 14, 16]]) {
    kp[h] = [hip[0], hip[1], vis]; kp[k] = [knee[0], knee[1], vis]; kp[a] = [ankle[0], ankle[1], vis];
  }
  return { t, kp };
}

/** 선 자세 → minAngle까지 내려갔다 올라오는 렙 1개. 30fps */
function squat(t0: number, minAngle: number, downMs = 800, upMs = 800, standMs = 600): Frame[] {
  const out: Frame[] = [];
  const step = 33;
  let t = t0;
  for (; t < t0 + standMs; t += step) out.push(legFrame(t, 180));
  const s = t;
  for (; t < s + downMs; t += step) out.push(legFrame(t, 180 - ((180 - minAngle) * (t - s)) / downMs));
  const b = t;
  for (; t < b + upMs; t += step) out.push(legFrame(t, minAngle + ((180 - minAngle) * (t - b)) / upMs));
  const e = t;
  for (; t < e + standMs; t += step) out.push(legFrame(t, 180));
  return out;
}

function run(frames: Frame[]): SquatRep[] {
  const counter = new SquatCounter(SIZE, SIZE);
  return frames.flatMap((f) => counter.update(f));
}

test('US-01 무릎 내각: 다리를 펴면 180도, 직각이면 90도', () => {
  assert.equal(Math.round(angleDeg([0, 0], [0, 1], [0, 2])!), 180);
  assert.equal(Math.round(angleDeg([0, 0], [0, 1], [1, 1])!), 90);
  assert.equal(angleDeg([0, 0], [0, 0], [1, 1]), null);
  assert.equal(Math.round(rawKneeAngle(legFrame(0, 120), SIZE, SIZE)!), 120);
});

test('US-01 다리 관절이 잘 안 보이면(가시도 0.2 미만) 각도를 재지 않는다', () => {
  assert.equal(rawKneeAngle(legFrame(0, 120, 0.1), SIZE, SIZE), null);
});

test('US-01 충분히 깊이(120도 이하) 앉았다 일어나면 인정 렙 1개', () => {
  const reps = run(squat(0, 80));
  assert.equal(reps.length, 1);
  assert.equal(reps[0].accepted, true);
  assert.equal(reps[0].reason, null);
});

test('US-01 덜 앉으면(시도 각도 145도보다 깊지만 120도보다 얕음) 미인정 · 더 깊이 앉기', () => {
  const reps = run(squat(0, 125));
  assert.equal(reps.length, 1);
  assert.equal(reps[0].accepted, false);
  assert.equal(reps[0].reason, 'SHALLOW_DEPTH');
});

test('US-01 살짝 굽혔다 펴는 것(145도 이상)은 렙으로 세지 않는다', () => {
  assert.equal(run(squat(0, 150)).length, 0);
});

test('US-01 너무 빨리 하면 미인정 · TOO_FAST', () => {
  const reps = run(squat(0, 80, 200, 200));
  assert.equal(reps.length, 1);
  assert.equal(reps[0].reason, 'TOO_FAST');
});

test('US-01 렙을 이어서 하면 각각 센다 (인정 2 + 미인정 1)', () => {
  const a = squat(0, 80);
  const b = squat(a[a.length - 1].t + 33, 125);
  const c = squat(b[b.length - 1].t + 33, 90);
  const reps = run([...a, ...b, ...c]);
  assert.deepEqual(reps.map((r) => r.accepted), [true, false, true]);
  assert.deepEqual(reps.map((r) => r.index), [1, 2, 3]);
});

test('US-01 앉은 채 1초 넘게 화면에서 사라지면 그 렙은 미인정 · OUT_OF_FRAME', () => {
  const frames = squat(0, 80);
  const bottom = frames.findIndex((f) => f.t >= 600 + 800); // 가장 깊이 앉은 순간
  const gone = frames.map((f, i) => (i > bottom && f.t < bottom * 33 + 1500 ? { t: f.t, kp: f.kp.map(() => null) } : f));
  const reps = run(gone);
  assert.equal(reps[0].accepted, false);
  assert.equal(reps[0].reason, 'OUT_OF_FRAME');
});

test('US-01 웹 카메라 안내: 다리가 안 보이면 물러나라고, 보이면 무릎 각도와 기준을 알려 준다', () => {
  assert.equal(squatHint(false, 120).ok, false);
  assert.match(squatHint(false, null).text, /발목까지/);
  assert.match(squatHint(true, 175).text, /무릎 175° · 서 있음/);
  assert.match(squatHint(true, 130.4).text, /무릎 130° · 더 앉아/);
  assert.match(squatHint(true, 95).text, /충분히 앉았어요/);
});

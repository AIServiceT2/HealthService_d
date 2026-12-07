// 운동 15종 목록과 안내 문구 (2026-12-07, 스쿼트 1종에서 넓힘. src/workout/catalog.ts, src/game/rules.ts)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISE_CATALOG, findExercise, josa, viewHint } from '../src/workout/catalog';
import { SKILL_NAMES, exerciseName, skillName } from '../src/game/rules';

test('US-01 AI 엔진이 판정하는 15종이 모두 있고 코드가 겹치지 않는다', () => {
  const codes = EXERCISE_CATALOG.map((e) => e.code);
  assert.equal(codes.length, 15);
  assert.equal(new Set(codes).size, 15);
  assert.equal(codes[0], 'SQUAT');
});

test('US-02 운동마다 스킬 이름이 있고 서로 다르다 (L3 서사 검사가 다른 스킬명을 거르므로)', () => {
  for (const e of EXERCISE_CATALOG) assert.ok(SKILL_NAMES[e.code], e.code);
  assert.equal(new Set(Object.values(SKILL_NAMES)).size, Object.keys(SKILL_NAMES).length);
  assert.equal(skillName('SQUAT'), '충격파 스톰프');
  assert.equal(exerciseName('PUSHUP'), '푸시업');
  assert.equal(skillName('UNKNOWN'), 'UNKNOWN');
});

test('US-01 이름 받침에 맞춰 은/는을 붙인다', () => {
  assert.equal(josa('푸시업', '은', '는'), '푸시업은');
  assert.equal(josa('스쿼트', '은', '는'), '스쿼트는');
  assert.equal(josa('하이 니', '은', '는'), '하이 니는');
});

test('US-01 촬영 안내: 사이드 런지는 정면, 푸시업은 옆모습, 모르는 운동은 일반 안내', () => {
  assert.match(viewHint(findExercise('SIDE_LUNGE')), /정면/);
  assert.match(viewHint(findExercise('PUSHUP')), /옆모습/);
  assert.match(viewHint(findExercise('SIDE_LEG_LIFT')), /배 쪽/);
  assert.equal(findExercise('PLANK'), null);
  assert.match(viewHint(null), /몸 전체/);
});

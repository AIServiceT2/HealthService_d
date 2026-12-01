// 판정 보류 렙 '다시 하기' 규칙 (2026-11-24 팀 결정, src/ui/routes.ts 머리말).
// 세션이 끝났을 때 인정되지 않은 렙(판정 보류·미인정)이 있으면, 그 횟수만큼 한 번만 다시 할 수 있다.
// 다시 하지 않으면(포기) 인정된 렙만 반영된다. 제출(API-026)은 세션당 한 번이라 다시 하기는 제출 전에 같은 세션에서 한다.
// 화면 없이 테스트할 수 있게 순수 함수로만 둔다 (Rep은 서버로 보내는 렙 기록 형식 그대로).
import type { Rep } from '../api/game';

export type Tally = { counted: number; held: number; total: number };

/** 렙 목록의 인정·보류(인정 안 됨) 개수 */
export function tally(reps: readonly Rep[]): Tally {
  const counted = reps.filter((r) => r.counted).length;
  return { counted, held: reps.length - counted, total: reps.length };
}

/** 다시 하기 목표 횟수 = 첫 세션에서 인정되지 않은 렙 수 */
export function retryTarget(firstRound: readonly Rep[]): number {
  return tally(firstRound).held;
}

/** 다시 하기를 제안할지: 보류 렙이 있고 아직 다시 하지 않았을 때만 (한 번만) */
export function canOfferRetry(firstRound: readonly Rep[], alreadyRetried: boolean): boolean {
  return !alreadyRetried && retryTarget(firstRound) > 0;
}

/** 다시 하기가 끝났는지: 목표 횟수만큼 시도했으면 끝 */
export function retryFinished(retryReps: readonly Rep[], target: number): boolean {
  return retryReps.length >= target;
}

/** 렙 하나를 뒤에 붙인다. 번호는 같은 세션 안에서 이어진다 (다시 하기 렙도 같은 세션의 렙) */
export function appendRep(reps: readonly Rep[], counted: boolean, at: Date): Rep[] {
  return [...reps, { repNo: reps.length + 1, ts: at.toISOString(), counted }];
}

export type RetryResult = {
  /** 다시 하기 전 인정 횟수 */
  before: number;
  /** 다시 하기 후 인정 횟수 (제출할 인정량) */
  after: number;
  /** 다시 하기 목표 (첫 세션의 보류 횟수) */
  target: number;
  /** 다시 하기에서 인정된 횟수 (목표를 넘지 않음) */
  recovered: number;
  /** 끝내 반영되지 않는 횟수 */
  short: number;
};

/**
 * 첫 세션 + 다시 하기를 합친 결과. 다시 하기에서 인정된 렙은 목표(보류 횟수)까지만 더한다.
 * reps = 세션 전체 렙, firstRoundLength = 첫 세션이 끝났을 때의 렙 개수.
 */
export function mergeRetry(reps: readonly Rep[], firstRoundLength: number): RetryResult {
  const first = reps.slice(0, firstRoundLength);
  const again = reps.slice(firstRoundLength);
  const before = tally(first).counted;
  const target = retryTarget(first);
  const recovered = Math.min(target, tally(again).counted);
  return { before, after: before + recovered, target, recovered, short: target - recovered };
}

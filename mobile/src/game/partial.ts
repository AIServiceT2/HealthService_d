// '일부만 불러옴' 상태 (2026-12-06). 화면 전체를 막지 않아도 되는 부가 조회(길드·보스·요약 등)는 실패해도 null로 두고,
// 실패가 있었는지만 기록해 화면 위에 '일부 정보를 불러오지 못했어요' 띠(PartialNotice)를 띄운다.
export function partialTracker() {
  let missed = 0;
  return {
    /** 실패하면 null을 주고 실패 수를 센다 */
    soft<T>(p: Promise<T>): Promise<T | null> {
      return p.catch(() => { missed += 1; return null; });
    },
    get partial() { return missed > 0; },
  };
}

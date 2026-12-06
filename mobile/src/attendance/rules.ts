// 출석 계산 (화면·저장과 분리한 순수 함수). 날짜는 모두 KST 'YYYY-MM-DD'.
// 출석 기준 (2026-12-02 이시은 결정): 앱에 들어와 출석 팝업의 '출석 체크하기'(또는 출석 현황의 '오늘 출석하기')를 누른 날.

export const KST_MS = 9 * 60 * 60 * 1000;

/** 시각(ms) → KST 날짜 'YYYY-MM-DD' */
export const kstKey = (ms: number) => new Date(ms + KST_MS).toISOString().slice(0, 10);

/** 'YYYY-MM-DD'에 n일을 더한다 */
export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** 요일 칸 상태: 출석함 / 안 함(지난 날) / 오늘(아직 안 함) / 아직 안 온 날 */
export type DayState = 'done' | 'miss' | 'today' | 'future';

export type AttendanceSummary = {
  today: string;
  attendedToday: boolean;
  week: DayState[]; // 월 … 일
  weekCount: number; // 이번 주 출석 일수
  monthCount: number; // 이번 달 출석 일수
  streak: number; // 오늘(또는 어제)까지 이어진 연속 출석 일수
};

export function summarize(dates: readonly string[], now = Date.now()): AttendanceSummary {
  const set = new Set(dates);
  const today = kstKey(now);
  const dow = (new Date(now + KST_MS).getUTCDay() + 6) % 7; // 월 0 … 일 6
  const monday = addDays(today, -dow);
  const week = Array.from({ length: 7 }, (_, i): DayState => {
    const key = addDays(monday, i);
    if (set.has(key)) return 'done';
    if (key === today) return 'today';
    return key > today ? 'future' : 'miss';
  });
  // 오늘 아직 출석하지 않았어도 어제까지 이어졌으면 연속으로 본다
  let cursor = set.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (set.has(cursor)) { streak += 1; cursor = addDays(cursor, -1); }
  return {
    today,
    attendedToday: set.has(today),
    week,
    weekCount: week.filter((s) => s === 'done').length,
    monthCount: dates.filter((d) => d.slice(0, 7) === today.slice(0, 7) && d <= today).length,
    streak,
  };
}

/** 주간 목표로 고를 수 있는 답 (온보딩 질문 3과 같은 글자) */
export const GOAL_ANSWERS = ['1~2회', '3~4회', '5회 이상'] as const;

/** 온보딩 질문 3 답 → 주간 목표 횟수 (정하지 않았으면 null) */
export function goalFromAnswer(answer: string | null | undefined): number | null {
  if (answer === '1~2회') return 2;
  if (answer === '3~4회') return 4;
  if (answer === '5회 이상') return 5;
  return null;
}

/** 목표 달성률 (%). 목표가 없으면 null */
export const goalPercent = (weekCount: number, goal: number | null) =>
  goal ? Math.min(100, Math.round((weekCount / goal) * 100)) : null;

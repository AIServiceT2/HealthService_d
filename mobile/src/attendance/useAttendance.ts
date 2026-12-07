// 출석 화면들이 함께 쓰는 훅: 내 계정(API-005) + 기기에 저장한 출석 기록 + 주간 목표.
// 화면에 다시 들어올 때마다 새로 읽는다 (팝업에서 출석한 뒤 출석 현황에 바로 반영).
import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { api } from '../auth/session';
import type { Me } from '../api/account';
import { errorMessage, peekCache, putCache } from '../game/useLoad';
import { goalFromAnswer, summarize, type AttendanceSummary } from './rules';
import { attendanceStore } from './store';

/** first: 이 기기에서 한 번도 출석한 적 없음 (회원가입 뒤 처음 들어온 경우) */
export type AttendanceState = { me: Me; summary: AttendanceSummary; goal: number | null; goalAnswer: string | null; first: boolean };

export function useAttendance() {
  // 마지막으로 받은 출석 상태를 먼저 그리고, 화면에 들어올 때마다 새로 읽는다 (2026-12-07)
  const [data, setDataState] = useState<AttendanceState | null>(() => peekCache<AttendanceState>('attendance') ?? null);
  const setData = useCallback((v: AttendanceState | null | ((d: AttendanceState | null) => AttendanceState | null)) => setDataState((prev) => {
    const next = typeof v === 'function' ? v(prev) : v;
    if (next) putCache('attendance', next);
    return next;
  }), []);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);

  const load = useCallback(async () => {
    try {
      const me = await api.me();
      const [dates, answer] = await Promise.all([attendanceStore.dates(me.id), attendanceStore.goalAnswer()]);
      if (alive.current) { setData({ me, summary: summarize(dates), goal: goalFromAnswer(answer), goalAnswer: goalFromAnswer(answer) ? answer : null, first: dates.length === 0 }); setError(null); }
    } catch (e) {
      if (alive.current) setError(errorMessage(e, '출석 정보를 불러오지 못했어요.'));
    }
  }, [setData]);

  useFocusEffect(useCallback(() => {
    alive.current = true;
    void load();
    return () => { alive.current = false; };
  }, [load]));

  /** 오늘 출석 체크 → 바뀐 요약을 돌려준다 */
  const checkIn = useCallback(async (): Promise<AttendanceSummary | null> => {
    if (!data || busy) return null;
    setBusy(true);
    try {
      const summary = summarize(await attendanceStore.checkIn(data.me.id));
      setData({ ...data, summary });
      return summary;
    } finally {
      setBusy(false);
    }
  }, [data, busy, setData]);

  /** 주간 목표 정하기·바꾸기 (온보딩 질문 3과 같은 저장소, 2026-12-06) */
  const setGoal = useCallback(async (answer: string) => {
    await attendanceStore.setGoalAnswer(answer);
    setData((d) => (d ? { ...d, goal: goalFromAnswer(answer), goalAnswer: answer } : d));
  }, [setData]);

  return { data, error, busy, reload: load, checkIn, setGoal };
}

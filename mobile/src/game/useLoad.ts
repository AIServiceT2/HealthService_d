// 조회 상태(로딩·오류·데이터)를 한곳에서 다룬다. 다시 조회할 때는 기존 데이터를 유지한다 (DESIGN.md 5절 공통 원칙).
// 2026-12-06: 실패 종류(errorKind: 인터넷 끊김·업데이트 필요·권한 없음·오류)를 함께 주고,
// 실패 뒤 다시 불러와 성공하면 스낵바로 '다시 불러왔어요'를 알린다 (src/ui/status.ts).
import { useCallback, useEffect, useRef, useState } from 'react';
import { HttpError } from '../api/http';
import { kindOf, type ErrorKind } from '../ui/status';
import { snack } from '../ui/snack';

export function errorMessage(error: unknown, fallback = '요청을 처리하지 못했어요.') {
  return error instanceof Error && error.message ? error.message : fallback;
}

export const isStatus = (error: unknown, status: number) => error instanceof HttpError && error.status === status;

// 2026-12-07: 한 번 받은 결과를 key로 기억해 두었다가, 같은 화면을 다시 열면 기억한 결과를 먼저 그리고 뒤에서 새로 받는다.
// (탭을 오갈 때마다 로딩 화면이 뜨던 것을 줄임) 로그아웃·탈퇴하면 clearLoadCache()로 지운다.
const cache = new Map<string, unknown>();
export const clearLoadCache = () => cache.clear();
/** useLoad를 쓰지 않는 훅(출석 등)도 같은 저장소에 기억한다 */
export const peekCache = <T,>(key: string) => cache.get(key) as T | undefined;
export const putCache = (key: string, value: unknown) => { cache.set(key, value); };

export function useLoad<T>(load: () => Promise<T>, deps: unknown[], opts: { key?: string } = {}) {
  const key = opts.key;
  const [data, setDataState] = useState<T | null>(() => (key && cache.has(key) ? (cache.get(key) as T) : null));
  const setData: typeof setDataState = (v) => setDataState((prev) => {
    const next = typeof v === 'function' ? (v as (p: T | null) => T | null)(prev) : v;
    if (key) { if (next == null) cache.delete(key); else cache.set(key, next); }
    return next;
  });
  const [error, setError] = useState<string | null>(null);
  const [errorKind, setErrorKind] = useState<ErrorKind | null>(null);
  const [loading, setLoading] = useState(true);
  const alive = useRef(true);
  const failed = useRef(false);
  useEffect(() => () => { alive.current = false; }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const reload = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      const value = await load();
      if (alive.current) {
        setData(value); setError(null); setErrorKind(null);
        if (failed.current) snack('다시 불러왔어요', 'success');
        failed.current = false;
      }
    } catch (e) {
      if (alive.current) { setError(errorMessage(e, '불러오지 못했어요.')); setErrorKind(kindOf(e)); failed.current = true; }
    } finally {
      if (alive.current) setLoading(false);
    }
  }, deps);

  useEffect(() => { void reload(); }, [reload]);
  return { data, error, errorKind, loading, reload, setData };
}

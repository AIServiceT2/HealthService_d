// 조회 상태 7가지 (2026-12-06 이시은 요청): 불러오는 중 · 일부만 불러옴 · 인터넷 끊김 · 업데이트 필요 · 성공 · 권한 없음 · 오류.
// 화면은 useLoad가 주는 errorKind로 ErrorState(kind)를 고르고, 일부 실패는 PartialNotice, 다시 불러와 성공하면 스낵바로 알린다.
// '업데이트 필요'는 서버가 426(Upgrade Required)이나 code UPDATE_REQUIRED를 보낼 때다.
// TODO(API 없음): 지금 서버는 앱 버전을 검사하지 않아 이 응답을 보내지 않는다. 버전 검사 API가 생기면 그대로 쓰인다.
import { HttpError } from '../api/http';

export type LoadKind = 'loading' | 'partial' | 'offline' | 'update' | 'success' | 'forbidden' | 'error';
/** 실패한 조회의 상태 (loading·partial·success 제외) */
export type ErrorKind = Extract<LoadKind, 'offline' | 'update' | 'forbidden' | 'error'>;

const browserOffline = () => {
  const nav = (globalThis as { navigator?: { onLine?: boolean } }).navigator;
  return nav?.onLine === false;
};

export function kindOf(error: unknown): ErrorKind {
  if (browserOffline()) return 'offline';
  if (!(error instanceof HttpError)) return 'error';
  if (error.code === 'NETWORK') return 'offline';
  if (error.status === 426 || error.code === 'UPDATE_REQUIRED') return 'update';
  if (error.status === 403 || error.code === 'FORBIDDEN') return 'forbidden';
  return 'error';
}

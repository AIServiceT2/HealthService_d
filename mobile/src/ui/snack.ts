// 스낵바 알림 보내기 (2026-12-06). 화면 어디서든 snack('저장했어요')를 부르면 앱 루트의 <SnackHost />가 아래에 띄운다.
// 컴포넌트가 아닌 곳(useLoad 등)에서도 부를 수 있게 React와 분리한 작은 알림 통로다.
export type SnackKind = 'success' | 'error' | 'info' | 'offline';
export type SnackItem = { id: number; message: string; kind: SnackKind; sticky?: boolean; action?: { label: string; onPress: () => void } };

let seq = 0;
const listeners = new Set<(item: SnackItem | null) => void>();

export function snack(message: string, kind: SnackKind = 'info', opts: { sticky?: boolean; action?: SnackItem['action'] } = {}) {
  const item: SnackItem = { id: ++seq, message, kind, ...opts };
  listeners.forEach((l) => l(item));
}
export const hideSnack = () => listeners.forEach((l) => l(null));
export function subscribeSnack(l: (item: SnackItem | null) => void) {
  listeners.add(l);
  return () => { listeners.delete(l); };
}

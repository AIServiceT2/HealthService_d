// 설정 화면 전용: 기기 안에만 두는 설정값과 길드 탈퇴 API.
// 알림 설정은 실제 푸시 기능·서버 저장 API가 없어 기기에만 저장한다 (TODO(API 없음): 알림 설정 저장·푸시 발송).
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { http } from '../auth/session';
import { clearLoadCache } from '../game/useLoad';

const NOTIFY_KEY = 'jeonunsi.notify';

// expo-secure-store는 웹 구현이 없어 웹 미리보기에서는 localStorage를 쓴다 (src/auth/session.ts와 같은 방식)
export async function readLocal(key: string): Promise<string | null> {
  if (Platform.OS === 'web') return globalThis.localStorage?.getItem(key) ?? null;
  return SecureStore.getItemAsync(key);
}
export async function writeLocal(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') { globalThis.localStorage?.setItem(key, value); return; }
  await SecureStore.setItemAsync(key, value);
}

/** 알림 받기 여부. 저장된 적 없으면 켜짐. */
export const notifyPref = {
  get: async () => (await readLocal(NOTIFY_KEY)) !== 'off',
  set: (on: boolean) => writeLocal(NOTIFY_KEY, on ? 'on' : 'off'),
};

/** API-014 길드 탈퇴 (DELETE /guilds/{guildId}/members/me). */
export const leaveGuild = (guildId: string) =>
  http.request<void>(`/guilds/${encodeURIComponent(guildId)}/members/me`, { method: 'DELETE' });

/** [추가] 회원탈퇴 DELETE /me (노션 명세에 없음, 2026-12-05). 비밀번호로 본인을 다시 확인한다. */
export const deleteAccount = async (password: string) => {
  await http.request<void>('/me', { method: 'DELETE', body: { password } });
  clearLoadCache(); // 지운 계정의 화면 데이터를 남기지 않는다
};

/**
 * 로그아웃 뒤 시작 화면으로: 쌓인 화면을 모두 닫은 다음(다음 프레임) 시작 화면으로 바꾼다.
 * 닫기와 바꾸기를 같은 순간에 부르면 닫기가 바꾸기를 덮어써 이전 화면(홈)에 남는다 (2026-12-02 확인).
 */
export function goToStartAfterLogout(router: { canDismiss: () => boolean; dismissAll: () => void; replace: (href: '/') => void }) {
  if (router.canDismiss()) router.dismissAll();
  setTimeout(() => router.replace('/'), 0);
}

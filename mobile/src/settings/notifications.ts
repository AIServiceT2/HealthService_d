// 알림 권한·출석 알림 (2026-12-05 이시은 요청: "알림 허용 실제로 만들어").
// - 폰(Android·iOS): expo-notifications로 OS 알림 권한을 요청하고, 허용하면 매일 저녁 출석 알림을 기기에서 예약한다.
// - 웹 미리보기: 브라우저 Notification 권한만 요청한다 (예약 알림은 웹에서 지원하지 않음).
// TODO(API 없음): 주간 보스·길드 소식 같은 서버 푸시는 푸시 토큰 저장 API·발송 서버가 생기면 붙인다.
// expo-notifications는 STACK.md에 없는 새 라이브러리 (팀 확인 필요). 새 네이티브 모듈이라 개발 빌드·APK를 다시 만들어야 폰에서 동작한다.
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { kstKey } from '../attendance/rules';
import { notifyPref, readLocal, writeLocal } from './store';

const REMINDER_ID = 'jeonunsi.attendance-reminder';
const REMINDER_HOUR = 20; // 매일 20:00 (기기 시간대) [제안]
const PROMPT_KEY = 'jeonunsi.notifyPrompt'; // 알림 허용 팝업을 띄운 날 (KST)

const isWeb = Platform.OS === 'web';
// 권한 창에 답하지 않으면 요청이 끝나지 않는다 (브라우저가 주소창 옆에 조용히 띄우는 경우 등) → 이 시간이 지나면 '아직 허용 안 됨'으로 본다
const REQUEST_TIMEOUT_MS = 8000;
const withTimeout = <T,>(p: Promise<T>, fallback: T) =>
  Promise.race([p, new Promise<T>((resolve) => setTimeout(() => resolve(fallback), REQUEST_TIMEOUT_MS))]);
type WebNotification = { permission: 'default' | 'granted' | 'denied'; requestPermission: () => Promise<string> };
const webNotification = (): WebNotification | undefined => (globalThis as { Notification?: WebNotification }).Notification;

if (!isWeb) {
  // 앱을 보고 있을 때 도착한 알림도 위에 띄운다
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

/** 지금 알림이 허용돼 있는지 (묻지 않고 확인만) */
export async function notificationsAllowed(): Promise<boolean> {
  if (isWeb) return webNotification()?.permission === 'granted';
  try { return (await Notifications.getPermissionsAsync()).granted; } catch { return false; }
}

/** OS(또는 브라우저)에 알림 권한을 요청한다. 허용되면 설정을 켜고 출석 알림을 예약한다 */
export async function requestNotifications(): Promise<boolean> {
  let granted = false;
  try {
    if (isWeb) {
      const n = webNotification();
      granted = !!n && (await withTimeout(n.requestPermission(), 'default')) === 'granted';
    } else {
      if (Platform.OS === 'android') {
        // Android 8 이상은 알림 채널이 있어야 알림이 뜬다
        await Notifications.setNotificationChannelAsync('default', { name: '기본 알림', importance: Notifications.AndroidImportance.DEFAULT });
      }
      granted = await withTimeout(Notifications.requestPermissionsAsync().then((r) => r.granted), false);
    }
  } catch {
    granted = false;
  }
  await notifyPref.set(granted);
  if (granted) await scheduleAttendanceReminder();
  return granted;
}

/** 매일 저녁 출석 알림 예약 (폰만). 같은 id로 다시 예약하면 이전 예약을 바꾼다 */
export async function scheduleAttendanceReminder(): Promise<void> {
  if (isWeb) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(REMINDER_ID);
    await Notifications.scheduleNotificationAsync({
      identifier: REMINDER_ID,
      content: { title: '오늘 출석하셨나요?', body: '전운시에 들어와 출석하고 연속 기록을 이어 가세요.' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: REMINDER_HOUR, minute: 0 },
    });
  } catch {
    // 예약 실패는 화면을 막지 않는다
  }
}

/** 설정에서 알림을 끄면 예약을 지운다 */
export async function cancelAttendanceReminder(): Promise<void> {
  if (isWeb) return;
  try { await Notifications.cancelScheduledNotificationAsync(REMINDER_ID); } catch { /* 없으면 그대로 */ }
}

/** 오늘 알림 허용 팝업을 띄워야 하는지: 하루 한 번, 아직 허용하지 않았을 때만 */
export async function shouldPromptNotifications(now = Date.now()): Promise<boolean> {
  if (isWeb && !webNotification()) return false; // 알림을 지원하지 않는 브라우저
  if (isWeb && webNotification()?.permission === 'denied') return false; // 브라우저에서 이미 거부함 (다시 물을 수 없음)
  if (await notificationsAllowed()) return false;
  return (await readLocal(PROMPT_KEY)) !== kstKey(now);
}
export const markNotifyPromptShown = (now = Date.now()) => writeLocal(PROMPT_KEY, kstKey(now));

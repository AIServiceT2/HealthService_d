// 홈에 들어올 때 하루 한 번 출석 팝업을 띄운다 (2026-12-02: 출석은 앱 진입 팝업에서).
// 오늘 이미 출석했거나, 오늘 이미 팝업을 띄웠으면(나중에를 눌렀어도) 다시 띄우지 않는다.
// 출석 팝업을 띄울 일이 없으면 알림 허용을 하루 한 번 묻는다 (2026-12-05). 출석 팝업을 닫고 홈으로 돌아오면 이 순서로 이어진다.
// 2026-12-06 이시은 요청: 우리 안내 시트(home/notify) 없이 OS(웹은 브라우저)의 알림 권한 창을 바로 띄운다. 결과는 스낵바로 알린다.
import { useCallback, useRef } from 'react';
import { useFocusEffect } from 'expo-router';
import { api } from '../auth/session';
import { useGo } from '../ui/kit';
import { summarize } from './rules';
import { attendanceStore } from './store';
import { markNotifyPromptShown, requestNotifications, shouldPromptNotifications } from '../settings/notifications';
import { snack } from '../ui/snack';

export function useAttendancePrompt() {
  const go = useGo();
  const goRef = useRef(go);
  goRef.current = go;
  useFocusEffect(useCallback(() => {
    let cancelled = false;
    void (async () => {
      try {
        const me = await api.me();
        const [dates, shown] = await Promise.all([attendanceStore.dates(me.id), attendanceStore.popupShownToday(me.id)]);
        if (cancelled) return;
        if (!shown && !summarize(dates).attendedToday) {
          await attendanceStore.markPopupShown(me.id);
          if (!cancelled) goRef.current('AttendancePopup');
          return;
        }
        if (!(await shouldPromptNotifications()) || cancelled) return;
        await markNotifyPromptShown();
        if (cancelled) return;
        const granted = await requestNotifications();
        snack(granted ? '매일 저녁 8시에 출석 알림을 보내 드려요' : '알림은 설정에서 언제든 켤 수 있어요', granted ? 'success' : 'info');
      } catch {
        // 로그인 전·네트워크 오류면 띄우지 않는다 (홈 화면이 자체 오류 안내를 보여 줌)
      }
    })();
    return () => { cancelled = true; };
  }, []));
}

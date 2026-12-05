// 홈에 들어올 때 하루 한 번 출석 팝업을 띄운다 (2026-12-02: 출석은 앱 진입 팝업에서).
// 오늘 이미 출석했거나, 오늘 이미 팝업을 띄웠으면(나중에를 눌렀어도) 다시 띄우지 않는다.
import { useCallback, useRef } from 'react';
import { useFocusEffect } from 'expo-router';
import { api } from '../auth/session';
import { useGo } from '../ui/kit';
import { summarize } from './rules';
import { attendanceStore } from './store';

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
        if (cancelled || shown || summarize(dates).attendedToday) return;
        await attendanceStore.markPopupShown(me.id);
        if (!cancelled) goRef.current('AttendancePopup');
      } catch {
        // 로그인 전·네트워크 오류면 띄우지 않는다 (홈 화면이 자체 오류 안내를 보여 줌)
      }
    })();
    return () => { cancelled = true; };
  }, []));
}

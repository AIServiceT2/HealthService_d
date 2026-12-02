// 출석 현황 (시안 design 2/screens/Attendance.html · 02 홈 · 출석 현황).
// 출석 API가 없어 출석 수치는 시안 자리 표시 그대로다 (TODO: 값 미정).
// 내 계정(API-005)으로 길드 소속 여부만 확인해, 길드가 없으면 '가입된 길드가 없습니다' 카드를 보여 주고 '순위 보기'는 내 길드로 보낸다.
import { api } from '../../src/auth/session';
import { useLoad } from '../../src/game/useLoad';
import { AttendanceBody } from '../../src/home/design';
import { Screen } from '../../src/ui/kit';

export default function Attendance() {
  // 실패하면 시안대로 길드 레이스를 보여 준다 (순위 보기는 길드 홈으로)
  const { data: me } = useLoad(() => api.me(), []);
  return (
    <Screen>
      <AttendanceBody noGuild={!!me && !me.guildId} guildId={me?.guildId} />
    </Screen>
  );
}

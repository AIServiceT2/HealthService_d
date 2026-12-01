// 출석 현황 · 길드 미가입 (시안 design 2/screens/AttendanceNoGuild.html). 출석 API가 없어 정적 화면 (TODO: 값 미정).
import { AttendanceBody } from '../../src/home/design';
import { Screen } from '../../src/ui/kit';

export default function AttendanceNoGuild() {
  return (
    <Screen>
      <AttendanceBody noGuild />
    </Screen>
  );
}

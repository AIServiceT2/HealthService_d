// 출석 현황 · 길드 미가입 (시안 design 2/screens/AttendanceNoGuild.html). 내용은 출석 현황과 같고 레이스 대신 길드 안내 카드.
import { AttendanceScreen } from '../../src/attendance/AttendanceScreen';

export default function AttendanceNoGuild() {
  return <AttendanceScreen forceNoGuild />;
}

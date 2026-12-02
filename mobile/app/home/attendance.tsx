// 출석 현황 (시안 design 2/screens/Attendance.html · 02 홈 · 출석 현황).
// 출석은 보통 앱에 들어올 때 뜨는 팝업(AttendancePopup)에서 하고, 여기서는 기록을 확인한다 (2026-12-02).
// 길드가 없으면 '가입된 길드가 없습니다' 카드를 보여 준다. 내용은 src/attendance/AttendanceScreen.tsx.
import { AttendanceScreen } from '../../src/attendance/AttendanceScreen';

export default function Attendance() {
  return <AttendanceScreen />;
}

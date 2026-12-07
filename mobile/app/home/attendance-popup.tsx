// 출석 알림 팝업 (시안 design 2/screens/AttendancePopup.html · 앱 진입 시). 홈 위에 transparentModal로 뜬다.
// 뒤의 홈은 실제 이전 화면이 비치므로 어둡게만 덮는다.
// 2026-12-02: 여기서 '출석 체크하기'를 누르는 순간 오늘 출석이 완료된다 → 출석 현황 + '출석 완료' 시트로 바꿔 확인하게 한다.
// 홈에 들어올 때 하루 한 번 자동으로 뜬다 (app/home/index.tsx). 출석 기록은 기기 저장 (src/attendance/store.ts).
// 2026-12-05: 처음 들어왔을 때(이 기기에서 출석 기록 없음)는 닫기·나중에 없이 '출석 체크하기'만 둔다.
// 2026-12-07: 첫 진입에도 '나중에'·닫기를 둔다 (로그인하자마자 홈을 가려 첫 데모 흐름을 막았음).
//   출석 체크 뒤에는 출석 현황으로 보내지 않고 홈 위에 '출석 완료' 시트만 띄운다 (확인하면 바로 홈).
// 출석 정보를 받기 전에는 팝업 내용을 그리지 않는다 (글자·버튼이 바뀌며 깜박이지 않게).
import { View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useAttendance } from '../../src/attendance/useAttendance';
import { CloseX, FLAME, WeekRow } from '../../src/home/design';
import { Icon, Scrim, Tap, Txt, colors, useGo, PopIn, Spinner } from '../../src/ui/kit';

export default function AttendancePopup() {
  const router = useRouter();
  const go = useGo();
  const close = () => (router.canGoBack() ? router.back() : go('Home', undefined, { replace: true }));
  const { data, busy, checkIn } = useAttendance();
  const done = !!data?.summary.attendedToday;
  // 출석 체크 → 팝업을 '출석 완료' 시트로 바꾼다. 뒤는 홈이라 확인하면 홈으로 돌아간다
  const onCheckIn = async () => {
    if (!(await checkIn())) return;
    go('AttendanceDone', undefined, { replace: true });
  };
  const streak = data ? (done ? data.summary.streak : data.summary.streak + 1) : null;
  const mustCheckIn = false; // 2026-12-07: 처음에도 닫을 수 있게 함 (위 머리 주석)
  const btnStyle = { flex: 1, height: 48, borderRadius: 999, alignItems: 'center', justifyContent: 'center' } as const;
  return (
    <View style={{ flex: 1 }}>
      {/* _layout의 기본 contentStyle(검정 바탕)을 지워 이전 화면이 비치게 한다 */}
      <Stack.Screen options={{ contentStyle: { backgroundColor: 'transparent' }, gestureEnabled: !mustCheckIn }} />
      {mustCheckIn || !data
        ? <Scrim color="rgba(0, 0, 0, 0.72)" />
        : <Tap label="닫기" onPress={close} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}><Scrim color="rgba(0, 0, 0, 0.72)" /></Tap>}

      {/* 출석 알림 */}
      {!data ? null : (
      <PopIn kind="card" accessibilityViewIsModal accessibilityLabel="출석 알림" style={{ position: 'absolute', left: 32, right: 32, top: 212, paddingTop: 28, paddingHorizontal: 20, paddingBottom: 20, borderRadius: 24, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center' }}>
        {!mustCheckIn && <CloseX onPress={close} size={20} color={colors.textTertiary} style={{ right: 8, top: 8 }} />}
        <View style={{ width: 72, height: 72, borderRadius: 22, backgroundColor: colors.accentTint, borderWidth: 1.5, borderColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Icon d={FLAME} size={40} color={colors.accent} />
        </View>
        <Txt w={700} size={20} align="center" style={{ marginTop: 16 }}>{done ? '오늘 출석을 마쳤습니다' : '오늘 아직 출석하지 않았습니다'}</Txt>
        <Txt size={14} color={colors.textSecondary} align="center" style={{ marginTop: 6 }}>
          {done ? '지금 ' : '지금 출석하면 '}<Txt w={700} size={14} color={colors.accent}>연속 {streak}일</Txt>{done ? '째입니다' : '이 됩니다'}
        </Txt>
        <WeekRow box={30} states={data.summary.week} style={{ marginTop: 18, alignSelf: 'stretch' }} />
        <View style={{ marginTop: 22, alignSelf: 'stretch', flexDirection: 'row', gap: 8 }}>
          {!mustCheckIn && (
            <Tap onPress={close} style={[btnStyle, { backgroundColor: colors.surface2 }]}>
              <Txt w={700} size={15}>나중에</Txt>
            </Tap>
          )}
          {done ? (
            <Tap to="Attendance" replace style={[btnStyle, { backgroundColor: colors.accent }]}>
              <Txt w={700} size={15} color={colors.onAccent}>출석 현황 보기</Txt>
            </Tap>
          ) : (
            <Tap label="출석 체크하기" onPress={() => void onCheckIn()} disabled={busy} style={[btnStyle, { backgroundColor: colors.accent }]}>
              {busy ? <Spinner size={18} color={colors.onAccent} track="rgba(0, 0, 0, 0.18)" /> : <Txt w={700} size={15} color={colors.onAccent}>출석 체크하기</Txt>}
            </Tap>
          )}
        </View>
      </PopIn>
      )}
    </View>
  );
}

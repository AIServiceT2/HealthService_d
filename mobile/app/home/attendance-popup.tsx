// 출석 알림 팝업 (시안 design 2/screens/AttendancePopup.html · 앱 진입 시). 홈 위에 transparentModal로 뜬다.
// 뒤의 홈은 실제 이전 화면이 비치므로 어둡게만 덮는다. 출석 API가 없어 연속 일수·요일 출석은 자리 표시 (TODO: 값 미정).
import { View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { CloseX, FLAME, WeekRow } from '../../src/home/design';
import { Icon, Scrim, Tap, Txt, colors, useGo } from '../../src/ui/kit';

export default function AttendancePopup() {
  const router = useRouter();
  const go = useGo();
  const close = () => (router.canGoBack() ? router.back() : go('Home', undefined, { replace: true }));
  return (
    <View style={{ flex: 1 }}>
      {/* _layout의 기본 contentStyle(검정 바탕)을 지워 이전 화면이 비치게 한다 */}
      <Stack.Screen options={{ contentStyle: { backgroundColor: 'transparent' } }} />
      <Tap label="닫기" onPress={close} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}><Scrim color="rgba(0, 0, 0, 0.72)" /></Tap>

      {/* 출석 알림 */}
      <View accessibilityViewIsModal accessibilityLabel="출석 알림" style={{ position: 'absolute', left: 32, right: 32, top: 212, paddingTop: 28, paddingHorizontal: 20, paddingBottom: 20, borderRadius: 24, backgroundColor: colors.surface, alignItems: 'center' }}>
        <CloseX onPress={close} size={20} color={colors.textTertiary} style={{ right: 8, top: 8 }} />
        <View style={{ width: 72, height: 72, borderRadius: 22, backgroundColor: colors.accentTint, alignItems: 'center', justifyContent: 'center' }}>
          <Icon d={FLAME} size={40} color={colors.accent} />
        </View>
        <Txt w={700} size={20} align="center" style={{ marginTop: 16 }}>오늘 아직 출석하지 않았습니다</Txt>
        <Txt size={14} color={colors.textSecondary} align="center" style={{ marginTop: 6 }}>
          지금 출석하면 <Txt w={700} size={14} color={colors.accent}>연속 [N]일</Txt>이 됩니다
        </Txt>{/* TODO: 값 미정 */}
        <WeekRow box={30} style={{ marginTop: 18, alignSelf: 'stretch' }} />
        <View style={{ marginTop: 22, alignSelf: 'stretch', flexDirection: 'row', gap: 8 }}>
          <Tap onPress={close} style={{ flex: 1, height: 48, borderRadius: 999, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' }}>
            <Txt w={700} size={15}>나중에</Txt>
          </Tap>
          {/* 팝업을 출석 현황으로 바꾼다. 출석 현황에서 뒤로 가면 홈 */}
          <Tap to="Attendance" replace style={{ flex: 1, height: 48, borderRadius: 999, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Txt w={700} size={15} color={colors.onAccent}>출석하러 가기</Txt>
          </Tap>
        </View>
      </View>
    </View>
  );
}

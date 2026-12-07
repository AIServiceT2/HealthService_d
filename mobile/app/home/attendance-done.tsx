// 출석 완료 (시안 design 2/screens/AttendanceDone.html). 출석 현황 위에 transparentModal로 뜨는 아래 시트.
// 뒤의 출석 현황은 실제 이전 화면이 비치므로 어둡게만 덮는다.
// 출석 팝업·출석 현황에서 출석 체크한 직후에 뜬다. 연속 일수는 기기에 저장한 출석 기록으로 계산 (src/attendance/).
import { View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useAttendance } from '../../src/attendance/useAttendance';
import { CloseX, Sheet } from '../../src/home/design';
import { ICON, Icon, PrimaryButton, Scrim, Tap, Txt, colors, useGo } from '../../src/ui/kit';

const SPARKLE = 'M5.827 13.004a.19.19 0 0 1 .346 0l.17.371a8.693 8.693 0 0 0 3.3 3.638l.265.155a.181.181 0 0 1 0 .316l-.265.155a8.693 8.693 0 0 0-3.3 3.638l-.17.372a.19.19 0 0 1-.346 0l-.17-.372a8.693 8.693 0 0 0-3.3-3.638l-.265-.155a.181.181 0 0 1 0-.316l.265-.155a8.693 8.693 0 0 0 3.47-4.01Zm.17 3.486-.175.206c-.125.14-.253.277-.385.41l-.2.198-.027.024.227.223.195.203.19.208.175.205.175-.205c.125-.14.253-.278.385-.411l.227-.223-.027-.024c-.135-.13-.267-.263-.395-.4l-.19-.208zm8.476-13.76a.331.331 0 0 1 .605 0l.15.336.148.314.195.39.226.42.112.196a15.214 15.214 0 0 0 3.895 4.437l.427.317a15.192 15.192 0 0 0 1.383.878.317.317 0 0 1 0 .553 15.258 15.258 0 0 0-1.082.67l-.36.251a15.213 15.213 0 0 0-4.263 4.71l-.131.232a14.95 14.95 0 0 0-.402.775l-.147.314-.15.336a.331.331 0 0 1-.606 0l-.15-.336-.148-.314-.196-.39-.225-.42-.113-.196a15.214 15.214 0 0 0-3.894-4.437l-.428-.316a15.153 15.153 0 0 0-1.382-.88.317.317 0 0 1 0-.552 15.298 15.298 0 0 0 1.082-.669l.36-.252a15.215 15.215 0 0 0 4.262-4.71l.132-.232c.141-.254.275-.512.402-.775l.147-.314zm.302 3.615a17.215 17.215 0 0 1-3.663 3.95 17.214 17.214 0 0 1 3.663 3.95 17.212 17.212 0 0 1 3.663-3.95 17.213 17.213 0 0 1-3.663-3.95';

export default function AttendanceDone() {
  const router = useRouter();
  const go = useGo();
  const { data } = useAttendance();
  // 이전 화면(홈)으로 돌아간다. 이전 화면이 없으면 홈을 연다 (2026-12-07: 출석 뒤 홈으로)
  const close = () => (router.canGoBack() ? router.back() : go('Home', undefined, { replace: true }));
  return (
    <View style={{ flex: 1 }}>
      {/* _layout의 기본 contentStyle(검정 바탕)을 지워 이전 화면이 비치게 한다 */}
      <Stack.Screen options={{ contentStyle: { backgroundColor: 'transparent' } }} />
      <Tap label="닫기" onPress={close} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}><Scrim /></Tap>

      <Sheet label="출석 완료" style={{ height: 400 }}>
        <CloseX onPress={close} />

        {/* 체크 그림 */}
        <View style={{ width: 140, height: 120, marginTop: 8 }}>
          <View style={{ position: 'absolute', left: 30, top: 10, width: 92, height: 92, borderRadius: 26, backgroundColor: colors.accent, transform: [{ rotate: '-8deg' }], alignItems: 'center', justifyContent: 'center' }}>
            <Icon d={ICON.check} size={48} color="#000000" />
          </View>
          <View style={{ position: 'absolute', left: 4, top: 6 }}><Icon d={SPARKLE} size={22} color="#FFFFFF" /></View>
          <View style={{ position: 'absolute', left: 2, top: 84, width: 26, height: 4, borderRadius: 999, backgroundColor: '#FFFFFF' }} />
          <View style={{ position: 'absolute', left: 10, top: 96, width: 16, height: 4, borderRadius: 999, backgroundColor: '#FFFFFF' }} />
        </View>

        <Txt face="display" size={20} accessibilityRole="header" style={{ marginTop: 16 }}>출석 완료</Txt>
        <Txt size={14} lh={1.5} color={colors.textSecondary} align="center" accessibilityLiveRegion="polite" style={{ marginTop: 8 }}>
          오늘도 출석했습니다. <Txt w={700} size={14} color={colors.accent}>연속 {data?.summary.streak ?? '—'}일째</Txt>입니다.
        </Txt>
        <PrimaryButton label="확인" onPress={close} style={{ marginTop: 'auto' }} />
      </Sheet>
    </View>
  );
}

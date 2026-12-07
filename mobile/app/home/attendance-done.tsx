// 출석 완료 (시안 design 2/screens/AttendanceDone.html). 출석 현황 위에 transparentModal로 뜨는 팝업 (2026-12-07: 아래 시트 → 가운데 팝업).
// 뒤의 출석 현황은 실제 이전 화면이 비치므로 어둡게만 덮는다.
// 출석 팝업·출석 현황에서 출석 체크한 직후에 뜬다. 연속 일수는 기기에 저장한 출석 기록으로 계산 (src/attendance/).
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Stack, useRouter } from 'expo-router';
import { useAttendance } from '../../src/attendance/useAttendance';
import { FLAME } from '../../src/home/design';
import { Icon, PopupCard, PopupLayer, Txt, colors, useGo } from '../../src/ui/kit';

const SPARKLE = 'm6.173 13.004.17.371a8.694 8.694 0 0 0 3.3 3.638l.265.155a.181.181 0 0 1 0 .316 8.693 8.693 0 0 0-3.565 3.793l-.17.372a.19.19 0 0 1-.346 0l-.17-.372a8.693 8.693 0 0 0-3.565-3.793.181.181 0 0 1 0-.316l.265-.155a8.694 8.694 0 0 0 3.3-3.638l.17-.371a.19.19 0 0 1 .346 0M15.078 2.73a15.213 15.213 0 0 0 6.536 7.288.317.317 0 0 1 0 .553 15.212 15.212 0 0 0-6.536 7.289.331.331 0 0 1-.605 0 15.212 15.212 0 0 0-6.536-7.289.317.317 0 0 1 0-.553 15.213 15.213 0 0 0 6.536-7.288.331.331 0 0 1 .605 0';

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
      {/* 2026-12-07 이시은 요청: 팝업 통일 모양(위 그림 + 작은 설명 + 라임 큰 제목 + 정보 알약 + 버튼) */}
      <PopupLayer onDismiss={close}>
        <PopupCard
          art={<CheckArt />}
          eyebrow="오늘 출석 완료"
          title={`연속 ${data?.summary.streak ?? '—'}일째 출석!`}
          info={<><Icon d={FLAME} size={18} color={colors.accent} /><Txt w={700} size={16}>이번 달 출석 <Txt w={700} size={16} color={colors.accent}>{data?.summary.monthCount ?? '—'}</Txt>일</Txt></>}
          confirmLabel="확인" onConfirm={close}
        />
      </PopupLayer>
    </View>
  );
}

/** 라임 체크 + 반짝이 그림 (팝업 위로 걸침) */
function CheckArt() {
  return (
    <View accessibilityElementsHidden style={{ width: 150, height: 130 }}>
      <View style={{ position: 'absolute', left: 30, top: 14, width: 100, height: 100, borderRadius: 28, backgroundColor: colors.accent, transform: [{ rotate: '-8deg' }], alignItems: 'center', justifyContent: 'center' }}>
        {/* 체크를 선으로 굵게 그림 (2026-12-07 이시은 요청: 더 두껍게) */}
        <Svg width={58} height={58} viewBox="0 0 24 24"><Path d="M5 12.6 9.6 17.2 19 7.4" stroke="#000000" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" fill="none" /></Svg>
      </View>
      <View style={{ position: 'absolute', left: 2, top: 4 }}><Icon d={SPARKLE} size={24} color="#FFFFFF" /></View>
      <View style={{ position: 'absolute', right: 0, top: 0 }}><Icon d={SPARKLE} size={18} color={colors.accent} /></View>
      <View style={{ position: 'absolute', left: 0, top: 92, width: 26, height: 4, borderRadius: 999, backgroundColor: '#FFFFFF' }} />
      <View style={{ position: 'absolute', left: 8, top: 104, width: 16, height: 4, borderRadius: 999, backgroundColor: '#FFFFFF' }} />
    </View>
  );
}

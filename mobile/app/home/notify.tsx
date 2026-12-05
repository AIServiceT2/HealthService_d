// 푸시 알림 설정 요청 (시안 design 2/screens/NotifyRequest.html · 06 상태 화면). transparentModal로 이전 화면 위에 뜬다.
// 뒤 화면은 실제 이전 화면이 비치므로 어둡게만 덮는다.
// TODO: 알림 권한 요청·저장 기능 없음 (알림 라이브러리·서버 API 미정). 지금은 두 버튼 모두 닫기만 한다.
import { View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { CloseX } from '../../src/home/design';
import { Icon, Scrim, Tap, Txt, colors, useGo, PopIn } from '../../src/ui/kit';

const BELL = 'M5 9a7 7 0 0 1 14 0v3.764l1.822 3.644A1.1 1.1 0 0 1 19.838 18h-3.964a4.002 4.002 0 0 1-7.748 0H4.162a1.1 1.1 0 0 1-.984-1.592L5 12.764zm5.268 9a2 2 0 0 0 3.464 0zM12 4a5 5 0 0 0-5 5v3.764a2 2 0 0 1-.211.894L5.619 16h12.763l-1.17-2.342a2.001 2.001 0 0 1-.212-.894V9a5 5 0 0 0-5-5';

const NOTES = ['알림 설정은 사이드 메뉴>설정에서 변경 가능합니다.', '전투 결과 도착 같은 꼭 필요한 안내는 알림을 끄더라도 앱 안에서 확인할 수 있습니다.'];
const btn = { flex: 1, height: 46, borderRadius: 9, alignItems: 'center', justifyContent: 'center' } as const;

export default function NotifyRequest() {
  const router = useRouter();
  const go = useGo();
  const close = () => (router.canGoBack() ? router.back() : go('Home', undefined, { replace: true }));
  return (
    <View style={{ flex: 1 }}>
      {/* _layout의 기본 contentStyle(검정 바탕)을 지워 이전 화면이 비치게 한다 */}
      <Stack.Screen options={{ contentStyle: { backgroundColor: 'transparent' } }} />
      <Scrim />

      {/* 푸시 알림 설정 팝업 */}
      <PopIn kind="card" accessibilityViewIsModal accessibilityLabel="푸시 알림 설정" style={{ position: 'absolute', left: 39, right: 39, top: 236, paddingTop: 44, paddingHorizontal: 24, paddingBottom: 24, borderRadius: 24, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
        <View style={{ alignItems: 'center', gap: 6 }}>
          <Txt w={700} size={20} ls={-0.3} align="center" accessibilityRole="header">푸시 알림 설정</Txt>
          <Txt size={14} color={colors.textTertiary} align="center">운동 알림 받기</Txt>
        </View>
        <View style={{ marginTop: 22, padding: 16, borderRadius: 12, backgroundColor: colors.surface2, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Icon d={BELL} size={30} color={colors.textSecondary} />
          <Txt w={600} size={14} style={{ lineHeight: 20.3 }}>출석·주간 보스·길드 소식을{'\n'}놓치지 않게 알려 드립니다!</Txt>
        </View>
        {/* 글머리표 목록 (시안 ul, 왼쪽 16 들여쓰기 + 점) */}
        <View style={{ marginTop: 16, paddingLeft: 16, gap: 6 }}>
          {NOTES.map((t) => (
            <View key={t}>
              <View style={{ position: 'absolute', left: -15, top: 8, width: 4.5, height: 4.5, borderRadius: 999, backgroundColor: colors.textTertiary }} />
              <Txt size={13} color={colors.textTertiary} style={{ lineHeight: 20.15 }}>{t}</Txt>
            </View>
          ))}
        </View>
        <View style={{ marginTop: 22, flexDirection: 'row', gap: 8 }}>
          <Tap label="거부하기" onPress={close} style={[btn, { backgroundColor: colors.surface2 }]}>
            <Txt w={600} size={15}>거부하기</Txt>
          </Tap>
          <Tap label="알림 받기" onPress={close} style={[btn, { backgroundColor: colors.accent }]}>
            <Txt w={600} size={15} color={colors.onAccent}>알림 받기</Txt>
          </Tap>
        </View>
        <CloseX onPress={close} size={24} />
      </PopIn>
    </View>
  );
}

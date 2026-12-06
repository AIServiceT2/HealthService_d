// 알림 허용 요청. 홈에서 하루 한 번 뜬다 (src/attendance/useAttendancePrompt.ts). transparentModal로 홈 위에 뜬다.
// 2026-12-06: Apple 권한 안내 화면 느낌으로 다시 그림 — 아래에서 올라오는 시트, 큰 앱 아이콘, 좋은 점 3줄(아이콘 + 제목 + 설명),
// 꽉 찬 주 버튼 하나와 그 아래 글자 버튼. 시안(NotifyRequest.html)의 2버튼 카드와 다르다 (디자인 확인 필요).
// '알림 켜기'는 OS(웹은 브라우저) 알림 권한을 요청하고, 허용되면 매일 저녁 출석 알림을 예약한다 (src/settings/notifications.ts).
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FLAME } from '../../src/home/design';
import { DICON } from '../../src/guild/design';
import { requestNotifications } from '../../src/settings/notifications';
import { Icon, PopIn, Scrim, Tap, Txt, colors, useGo, Spinner } from '../../src/ui/kit';

const BELL = 'M5 9a7 7 0 0 1 14 0v3.764l1.822 3.644A1.1 1.1 0 0 1 19.838 18h-3.964a4.002 4.002 0 0 1-7.748 0H4.162a1.1 1.1 0 0 1-.984-1.592L5 12.764zm5.268 9a2 2 0 0 0 3.464 0zM12 4a5 5 0 0 0-5 5v3.764a2 2 0 0 1-.211.894L5.619 16h12.763l-1.17-2.342a2.001 2.001 0 0 1-.212-.894V9a5 5 0 0 0-5-5';

const BENEFITS: { icon: string | string[]; title: string; desc: string }[] = [
  { icon: FLAME, title: '연속 출석 지키기', desc: '매일 저녁 8시, 출석을 잊지 않게 알려 드려요.' },
  { icon: DICON.trophy, title: '운동 습관 만들기', desc: '정한 주간 목표를 채우도록 가볍게 챙겨 드려요.' },
  { icon: DICON.gift, title: '꼭 필요한 알림만', desc: '광고 없이, 설정에서 언제든 끌 수 있어요.' },
];

export default function NotifyRequest() {
  const router = useRouter();
  const go = useGo();
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  const [denied, setDenied] = useState(false); // 허용되지 않음 (거부했거나 권한 창에 답하지 않음)
  const close = () => (router.canGoBack() ? router.back() : go('Home', undefined, { replace: true }));
  const allow = async () => {
    if (busy) return;
    setBusy(true);
    let granted = false;
    try { granted = await requestNotifications(); } finally { setBusy(false); }
    if (granted) close(); else setDenied(true);
  };

  return (
    <View style={{ flex: 1 }}>
      {/* _layout의 기본 contentStyle(검정 바탕)을 지워 홈이 비치게 한다 */}
      <Stack.Screen options={{ contentStyle: { backgroundColor: 'transparent' } }} />
      <PopIn kind="fade" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
        <Pressable accessibilityLabel="닫기" onPress={busy ? undefined : close} style={{ flex: 1 }}><Scrim color="rgba(0, 0, 0, 0.6)" /></Pressable>
      </PopIn>

      <PopIn kind="sheet" accessibilityViewIsModal accessibilityLabel="알림 허용"
        style={{
          position: 'absolute', left: 8, right: 8, bottom: Math.max(insets.bottom, 8),
          paddingTop: 10, paddingHorizontal: 24, paddingBottom: 18, borderRadius: 32,
          backgroundColor: '#1C1C1E', borderWidth: 0.5, borderColor: 'rgba(255, 255, 255, 0.12)',
        }}>
        {/* 끌어내리기 손잡이 모양 (장식) */}
        <View style={{ alignSelf: 'center', width: 36, height: 5, borderRadius: 999, backgroundColor: 'rgba(255, 255, 255, 0.25)' }} />

        {/* 앱 아이콘 느낌의 둥근 사각 + 종 */}
        <View style={{ alignSelf: 'center', marginTop: 22, width: 72, height: 72, borderRadius: 18, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Icon d={BELL} size={38} color={colors.onAccent} />
          <View style={{ position: 'absolute', right: -5, top: -5, minWidth: 24, height: 24, paddingHorizontal: 6, borderRadius: 999, backgroundColor: '#FF453A', borderWidth: 3, borderColor: '#1C1C1E', alignItems: 'center', justifyContent: 'center' }}>
            <Txt w={700} size={11} color="#FFFFFF">1</Txt>
          </View>
        </View>

        <Txt w={700} size={24} ls={-0.5} align="center" accessibilityRole="header" style={{ marginTop: 18 }}>알림을 켜 둘까요?</Txt>
        <Txt size={15} lh={1.4} color="rgba(235, 235, 245, 0.6)" align="center" style={{ marginTop: 6 }}>운동을 이어 가는 데 필요한 순간에만 알려 드려요.</Txt>

        {/* 좋은 점 */}
        <View style={{ marginTop: 26, gap: 20 }}>
          {BENEFITS.map((b) => (
            <View key={b.title} style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <View style={{ width: 40, alignItems: 'center' }}>
                <Icon d={b.icon} size={30} color={colors.accent} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt w={600} size={15}>{b.title}</Txt>
                <Txt size={14} lh={1.35} color="rgba(235, 235, 245, 0.6)">{b.desc}</Txt>
              </View>
            </View>
          ))}
        </View>

        {denied && (
          <Txt size={13} lh={1.45} color="#FF9F0A" align="center" accessibilityLiveRegion="polite" style={{ marginTop: 22 }}>
            알림이 아직 허용되지 않았어요.{'\n'}휴대폰(브라우저) 설정에서 전운시 알림을 허용해 주세요.
          </Txt>
        )}

        {/* 주 버튼 + 글자 버튼 */}
        <Tap label={denied ? '다시 시도' : '알림 켜기'} onPress={() => void allow()} disabled={busy}
          style={{ marginTop: denied ? 14 : 30, height: 52, borderRadius: 14, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
          {busy ? <Spinner size={18} color={colors.onAccent} track="rgba(0, 0, 0, 0.18)" /> : <Txt w={700} size={17} color={colors.onAccent}>{denied ? '다시 시도' : '알림 켜기'}</Txt>}
        </Tap>
        <Tap label="나중에" onPress={close} disabled={busy} style={{ marginTop: 4, height: 46, alignItems: 'center', justifyContent: 'center' }}>
          <Txt w={600} size={16} color={colors.accent}>나중에</Txt>
        </Tap>
      </PopIn>
    </View>
  );
}

// 알림 허용 요청. 홈에서 하루 한 번 뜬다 (src/attendance/useAttendancePrompt.ts). transparentModal로 홈 위에 뜬다.
// 2026-12-07: 공통 팝업(PopupCard) 모양으로 바꿈 — 위에 큰 앱 아이콘, 좋은 점 3줄, 아래 '나중에'·'알림 켜기' 두 버튼.
// '알림 켜기'는 OS(웹은 브라우저) 알림 권한을 요청하고, 허용되면 매일 저녁 출석 알림을 예약한다 (src/settings/notifications.ts).
import { useState } from 'react';
import { View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { FLAME } from '../../src/home/design';
import { DICON } from '../../src/guild/design';
import { requestNotifications } from '../../src/settings/notifications';
import { Icon, PopupCard, PopupLayer, Txt, colors, useGo } from '../../src/ui/kit';

const BELL = 'M12 2a7 7 0 0 0-7 7v3.528a1 1 0 0 1-.105.447l-1.717 3.433A1.1 1.1 0 0 0 4.162 18h15.676a1.1 1.1 0 0 0 .984-1.592l-1.716-3.433a1 1 0 0 1-.106-.447V9a7 7 0 0 0-7-7m0 19a3.001 3.001 0 0 1-2.83-2h5.66A3.001 3.001 0 0 1 12 21';

const BENEFITS: { icon: string | string[]; title: string; desc: string }[] = [
  { icon: FLAME, title: '연속 출석 지키기', desc: '매일 저녁 8시, 출석을 잊지 않게 알려 드려요.' },
  { icon: DICON.trophy, title: '운동 습관 만들기', desc: '정한 주간 목표를 채우도록 가볍게 챙겨 드려요.' },
  { icon: DICON.gift, title: '꼭 필요한 알림만', desc: '광고 없이, 설정에서 언제든 끌 수 있어요.' },
];

export default function NotifyRequest() {
  const router = useRouter();
  const go = useGo();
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

  // 2026-12-07 이시은 요청: 팝업 모양 통일 (가운데 카드 + 위에 그림 + 연한 라임 '나중에' / 라임 '알림 켜기'. src/ui/kit.tsx PopupCard)
  return (
    <View style={{ flex: 1 }}>
      {/* _layout의 기본 contentStyle(검정 바탕)을 지워 홈이 비치게 한다 */}
      <Stack.Screen options={{ contentStyle: { backgroundColor: 'transparent' } }} />
      <PopupLayer onDismiss={busy ? undefined : close}>
        <PopupCard
          art={(
            // 앱 아이콘 느낌의 둥근 사각 + 종
            <View style={{ width: 112, height: 112, borderRadius: 30, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Icon d={BELL} size={58} color={colors.onAccent} />
              <View style={{ position: 'absolute', right: -6, top: -6, minWidth: 30, height: 30, paddingHorizontal: 8, borderRadius: 999, backgroundColor: '#FF453A', borderWidth: 3, borderColor: colors.popup, alignItems: 'center', justifyContent: 'center' }}>
                <Txt w={700} size={13} color="#FFFFFF">1</Txt>
              </View>
            </View>
          )}
          eyebrow="출석 알림"
          title="알림을 켜 둘까요?"
          message="운동을 이어 가는 데 필요한 순간에만 알려 드려요."
          error={denied ? '알림이 아직 허용되지 않았어요. 휴대폰(브라우저) 설정에서 전운시 알림을 허용해 주세요.' : null}
          cancelLabel="나중에" onCancel={close}
          confirmLabel={denied ? '다시 시도' : '알림 켜기'} onConfirm={() => void allow()} busy={busy}
        >
          {/* 좋은 점 */}
          <View style={{ alignSelf: 'stretch', marginTop: 18, gap: 14 }}>
            {BENEFITS.map((b) => (
              <View key={b.title} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <View style={{ width: 40, height: 40, borderRadius: 999, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon d={b.icon} size={22} color={colors.accent} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt w={600} size={15}>{b.title}</Txt>
                  <Txt size={13} lh={1.35} color={colors.textSecondary}>{b.desc}</Txt>
                </View>
              </View>
            ))}
          </View>
        </PopupCard>
      </PopupLayer>
    </View>
  );
}

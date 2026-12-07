// 홈 사이드 메뉴 (시안 design 2/screens/HomeMenu.html · 02 홈 · 메뉴). _layout.tsx에서 transparentModal(animation none)로 연다.
// 열 때: 홈 화면이 오른쪽 뒤로 밀리며 작아지고(겹친 카드), 메뉴 글자가 왼쪽에서 들어온다 (react-native-reanimated, 약 250ms).
// 닫을 때(X·오른쪽 홈 카드 누르기·안드로이드 뒤로가기): 거꾸로 재생한 뒤 홈으로 돌아간다. 동작 줄이기 설정이면 움직이지 않는다.
// 메뉴 항목은 메뉴 위에 화면을 연다. 그 화면에서 뒤로 가면 메뉴로 돌아온다 (시안의 뒤로 버튼이 HomeMenu를 가리킴).
// 2026-11-24 팀 결정으로 사람 확인 기능(받은 확인 요청)은 없앴다.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import Animated, { Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Polygon } from 'react-native-svg';
import { api, logout } from '../../src/auth/session';
import { goToStartAfterLogout } from '../../src/settings/store';
import { useLoad } from '../../src/game/useLoad';
import { CLOSE, MENU, abs } from '../../src/home/design';
import { ConfirmDialog, FRAME, Icon, Txt, colors, useGo, type Params } from '../../src/ui/kit';
import type { ScreenName } from '../../src/ui/routes';

const DURATION = 250;
const EASE = Easing.out(Easing.cubic);

// 뒤로 밀린 홈 카드 3장의 시안 위치 (뒤 → 앞)
const CARDS = [
  { left: 258, top: 100, width: 200, height: 644, color: colors.surface2 },
  { left: 266, top: 88, width: 200, height: 668, color: '#3A3A3C' },
  { left: 274, top: 77, width: 220, height: 690, color: '#000000' },
] as const;

type Item = { id: MenuPlace | 'records' | 'attendance' | 'logout'; label: string; to?: ScreenName; params?: Params; onPress?: () => void; disabled?: boolean };
/** 메뉴를 연 화면. 그 항목을 '지금 보는 곳'으로 표시한다 (2026-12-06 이시은 요청). 열 때 ?from=으로 넘긴다. 기본은 홈 */
type MenuPlace = 'home' | 'character' | 'guild' | 'mypage';

export default function HomeMenu() {
  const router = useRouter();
  const go = useGo();
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const { data: me } = useLoad(() => api.me(), []);
  const [leaving, setLeaving] = useState(false);
  const [askLogout, setAskLogout] = useState(false); // 로그아웃 전에 한 번 더 묻는다 (2026-12-02)

  // 0 = 홈 화면 그대로(전체 화면), 1 = 메뉴가 열린 시안 상태
  const p = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (!reduced) p.value = withTiming(1, { duration: DURATION, easing: EASE });
  }, [p, reduced]);

  // 이 화면이 빠지는 것을 막고 있는지. 닫기 애니메이션이 끝나면 false로 바꾸고 미뤄 둔 이동(pending)을 실행한다
  const [prevent, setPrevent] = useState(true);
  const pending = useRef<(() => void) | null>(null);
  const closing = useRef(false);
  useEffect(() => {
    if (prevent || !pending.current) return;
    const run = pending.current;
    pending.current = null;
    run();
  }, [prevent]);
  /** 막기를 풀고 다음 렌더에서 fn 실행 */
  const release = useCallback((fn: () => void) => { pending.current = fn; setPrevent(false); }, []);

  /** 거꾸로 재생한 뒤 done 실행 */
  const playClose = useCallback((done: () => void) => {
    if (closing.current) return;
    closing.current = true;
    if (reduced) { done(); return; }
    p.value = withTiming(0, { duration: DURATION, easing: EASE }, (ok) => {
      'worklet';
      if (ok) scheduleOnRN(done);
    });
  }, [p, reduced]);

  // 안드로이드 뒤로가기 버튼·제스처·router.back 등 이 화면이 빠지는 모든 경우에 닫기 애니메이션을 먼저 재생한다
  usePreventRemove(prevent, ({ repeat }) => playClose(() => release(repeat)));

  /** 메뉴 닫고 홈으로 (이전 화면이 없으면 홈으로 바꿈). 이전 화면이 있으면 usePreventRemove가 애니메이션을 재생한다 */
  const close = () => {
    if (closing.current) return;
    if (router.canGoBack()) router.back();
    else playClose(() => release(() => go('Home', undefined, { replace: true })));
  };

  const { from } = useLocalSearchParams<{ from?: string }>();
  const current: MenuPlace = from === 'guild' || from === 'character' || from === 'mypage' ? from : 'home';
  // 홈: 메뉴를 닫고 홈으로 (메뉴는 홈 위에 열려 있다)
  const items: Item[] = [{ id: 'home', label: '홈', onPress: close }, { id: 'character', label: '내 캐릭터', to: 'CharacterStats' }];
  // 2026-12-05: 메뉴에는 '내 길드'만 둔다 (글자가 '길드 만들기'로 바뀌며 깜박이지 않게). 길드가 없으면 길드 홈(찾기·만들기)으로.
  // 길드 만들기는 홈의 길드 카드 위 '길드 새로 만들기'에서 한다.
  if (me?.guildId) items.push({ id: 'guild', label: '내 길드', to: 'GuildDetail', params: { id: me.guildId } });
  else if (me) items.push({ id: 'guild', label: '내 길드', to: 'GuildHome' });
  else items.push({ id: 'guild', label: '내 길드', disabled: true }); // 계정 정보를 받기 전
  items.push(
    { id: 'records', label: '운동 기록', to: 'WorkoutRecord' },
    // 출석 API가 없어 길드 소속 여부로만 화면을 고른다
    { id: 'attendance', label: '출석 체크', to: me && !me.guildId ? 'AttendanceNoGuild' : 'Attendance' },
    // 마이페이지 (2026-12-07: '설정' 항목을 바꿈). 설정은 마이페이지의 톱니바퀴로 들어간다.
    // 메뉴를 먼저 닫고(애니메이션) 연다. 메뉴 위에 쌓으면 설정에서 로그아웃할 때 메뉴가 화면 닫기를 가로채 홈에 남는다.
    {
      id: 'mypage', label: '마이페이지', onPress: () => playClose(() => release(() => {
        if (router.canGoBack()) { router.back(); go('MyPage'); } else go('MyPage', undefined, { replace: true });
      })),
    },
    { id: 'logout', label: '로그아웃', onPress: () => setAskLogout(true) },
  );

  const doLogout = async () => {
    if (leaving) return;
    setLeaving(true);
    await logout(); // 서버 실패와 관계없이 기기의 토큰을 지운다
    setAskLogout(false);
    // 로그아웃은 애니메이션 없이 바로 시작 화면으로
    release(() => goToStartAfterLogout(router));
  };

  // ── 애니메이션 스타일 ──
  const fullH = Math.max(height, FRAME.height);
  const bgStyle = useAnimatedStyle(() => ({ opacity: p.value }));
  const panelStyle = useAnimatedStyle(() => ({
    opacity: p.value,
    transform: [{ translateX: interpolate(p.value, [0, 1], [-40, 0]) }],
  }));
  const backCard = useCardStyle(p, 0, width, fullH);
  const midCard = useCardStyle(p, 1, width, fullH);
  const frontCard = useCardStyle(p, 2, width, fullH);
  // 맨 앞 카드: 처음엔 투명(실제 홈이 비침) → 검정 카드로
  const frontFill = useAnimatedStyle(() => ({ opacity: p.value }));
  const frontContent = useAnimatedStyle(() => ({ opacity: interpolate(p.value, [0.4, 1], [0, 1], 'clamp') }));

  return (
    <View style={{ flex: 1 }}>
      {/* _layout의 기본 contentStyle(검정 바탕)을 지워 이전 화면이 비치게 한다 */}
      <Stack.Screen options={{ contentStyle: { backgroundColor: 'transparent' } }} />
      {/* 메뉴 바탕 + 배경 육각형 */}
      <Animated.View pointerEvents="none" style={[abs({ left: 0, right: 0, top: 0, bottom: 0, backgroundColor: colors.bg }), bgStyle]}>
        <Svg width={390} height={844} viewBox="0 0 390 844" style={abs({ left: 0, top: 0 })}>
          <Polygon points="235.1,173.0 235.1,195.0 216.0,206.0 196.9,195.0 196.9,173.0 216.0,162.0" fill="#FFFFFF" fillOpacity={0.06} />
          <Polygon points="53.7,590.5 53.7,607.5 39.0,616.0 24.3,607.5 24.3,590.5 39.0,582.0" fill="#FFFFFF" fillOpacity={0.05} />
          <Polygon points="270.7,747.5 270.7,764.5 256.0,773.0 241.3,764.5 241.3,747.5 256.0,739.0" fill="#FFFFFF" fillOpacity={0.05} />
        </Svg>
      </Animated.View>

      {/* 뒤로 밀린 홈 화면 (겹친 카드). 누르면 메뉴를 닫고 홈으로 */}
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none" style={abs({ left: 0, right: 0, top: 0, bottom: 0 })}>
        <Animated.View style={[abs({ backgroundColor: CARDS[0].color }), backCard]} />
        <Animated.View style={[abs({ backgroundColor: CARDS[1].color }), midCard]} />
        <Animated.View style={[abs({ overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: -10, height: 0 }, shadowOpacity: 0.45, shadowRadius: 24, elevation: 12 }), frontCard]}>
          <Animated.View style={[abs({ left: 0, right: 0, top: 0, bottom: 0, backgroundColor: '#000000' }), frontFill]} />
          <Animated.View style={[abs({ left: 0, top: 0, width: 220, height: 690 }), frontContent]}>
            <MiniHome nickname={me?.nickname ?? ''} leader={!!me?.isGuildLeader} />
          </Animated.View>
        </Animated.View>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="메뉴 닫고 홈으로" onPress={close}
        style={abs({ left: 258, right: 0, top: 0, bottom: 0 })} />

      {/* 메뉴 */}
      <Animated.View style={[abs({ left: 0, top: 0, width: 258, bottom: 0 }), panelStyle]}>
        <Pressable accessibilityRole="button" accessibilityLabel="메뉴 닫기" onPress={close}
          // 2026-12-07 이시은 요청: 동그라미 없이 홈 햄버거와 같은 자리·색·크기 (left 12, top 50, 24, 흰색)
          style={({ pressed }) => [abs({ left: 12, top: 50, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }), pressed && { opacity: 0.5 }]}>
          <Icon d={CLOSE} size={24} color={colors.text} />
        </Pressable>
        <View accessibilityRole="menu" accessibilityLabel="메뉴" style={abs({ left: 22, top: 133, width: 230, gap: 22 })}>
          {items.map((it) => {
            const here = it.id === current;
            return (
              <Pressable key={it.id} accessibilityRole="menuitem" accessibilityState={{ disabled: !!(it.disabled || leaving), selected: here }}
                accessibilityLabel={here ? `${it.label}, 지금 보는 화면` : it.label}
                disabled={it.disabled || leaving}
                // 지금 보는 화면을 누르면 메뉴만 닫는다
                onPress={() => (here ? close() : it.onPress ? it.onPress() : it.to && go(it.to, it.params))}
                style={({ pressed }) => [{ height: 48, justifyContent: 'center' }, pressed && { opacity: 0.5 }]}>
                {/* 지금 보는 화면: 왼쪽 라임 막대 + 라임 글자 */}
                {here && <View style={{ position: 'absolute', left: -22, top: 10, bottom: 10, width: 4, borderTopRightRadius: 4, borderBottomRightRadius: 4, backgroundColor: colors.accent }} />}
                <Txt w={here ? 700 : 600} size={20} color={here ? colors.accent : colors.text}>{it.label}</Txt>
              </Pressable>
            );
          })}
        </View>
      </Animated.View>

      <ConfirmDialog
        visible={askLogout} title="로그아웃하시겠습니까?" message="다시 들어오려면 이메일과 비밀번호로 로그인해야 합니다."
        confirmLabel="로그아웃" onConfirm={() => void doLogout()} onCancel={() => setAskLogout(false)} busy={leaving}
      />
    </View>
  );
}

/** 겹친 카드 i: 0이면 전체 화면(홈 그대로), 1이면 시안 자리. 뒤 두 장은 나타나기만 한다 */
function useCardStyle(p: SharedValue<number>, i: number, width: number, fullH: number) {
  const c = CARDS[i];
  return useAnimatedStyle(() => ({
    left: interpolate(p.value, [0, 1], [0, c.left]),
    top: interpolate(p.value, [0, 1], [0, c.top]),
    width: interpolate(p.value, [0, 1], [width, c.width]),
    height: interpolate(p.value, [0, 1], [fullH, c.height]),
    borderRadius: interpolate(p.value, [0, 1], [0, 32]),
    opacity: i === 2 ? 1 : p.value,
  }));
}

/** 맨 앞 카드 안의 홈 화면 축소 그림 (시안 그대로, 장식) */
function MiniHome({ nickname, leader }: { nickname: string; leader: boolean }) {
  return (
    <>
      <View style={abs({ left: 12, top: 55 })}><Icon d={MENU} size={20} color={colors.text} /></View>
      <View style={abs({ left: 60, top: 48, width: 200, height: 34, borderRadius: 999, borderWidth: 1.5, borderColor: colors.border, paddingLeft: 14, justifyContent: 'center' })}>
        <Txt size={13} color={colors.textTertiary}>운동 검색</Txt>
      </View>
      <Txt w={700} size={13} style={abs({ left: 20, top: 104 })}>전체</Txt>
      <View style={abs({ left: 22, top: 124, width: 22, height: 3, borderRadius: 999, backgroundColor: colors.accent })} />
      <Txt size={13} color={colors.textTertiary} style={abs({ left: 66, top: 104 })}>하체</Txt>
      <View style={abs({ left: 16, top: 150, width: 30, height: 280, borderTopRightRadius: 18, borderBottomRightRadius: 18, borderWidth: 1.5, borderLeftWidth: 0, borderColor: '#3A3A3C' })} />
      <View style={abs({ left: 36, top: 140, width: 200, height: 300, borderRadius: 20, borderWidth: 1.5, borderColor: colors.accent })} />
      <View style={abs({ left: 42, top: 148, width: 200, height: 284, borderRadius: 16, backgroundColor: colors.accent })} />
      <Txt face="display" size={20} color="#000000" style={abs({ left: 56, top: 396 })}>스쿼트 길드</Txt>
      <View style={abs({ left: 22, top: 470, width: 28, height: 28, borderRadius: 999, backgroundColor: colors.textDisabled })} />
      {/* 시안은 '길드장 [닉네임]'. 실제 내 닉네임을 넣되, 길드장이 아니면 '나'로 표시한다 */}
      <Txt size={13} color={colors.textTertiary} style={abs({ left: 58, top: 468 })}>{leader ? '길드장' : '나'}</Txt>
      <Txt w={700} size={13} numberOfLines={1} style={abs({ left: 58, top: 485, width: 150 })}>{nickname}</Txt>
      <View style={abs({ left: 20, top: 530, width: 180, height: 8, borderRadius: 999, backgroundColor: colors.surface2 })} />
      <View style={abs({ left: 40, top: 548, width: 140, height: 8, borderRadius: 999, backgroundColor: colors.surface2 })} />
    </>
  );
}

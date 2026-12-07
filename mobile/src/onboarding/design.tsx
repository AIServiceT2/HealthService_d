// 시작·로그인·비밀번호 찾기·가입·온보딩 화면이 같이 쓰는 부품 (디자인 인수 자료 design 2 기준).
// src/publish/parts/a.tsx·b.tsx에서 옮겨 왔고, 정적 시안 부품에 입력·선택·오류 표시를 더했다. 시안 숫자를 그대로 쓴다.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { AccessibilityInfo, Animated, Easing, PanResponder, Platform, Pressable, TextInput, View, useWindowDimensions, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { BackButton, Icon, ICON, Img, PrimaryButton, Screen, Tap, Txt, colors, familyOf, useGo } from '../ui/kit';
import type { ScreenName } from '../ui/routes';
import { PageDots } from '../ui/interaction';

/** 오류 글자 색 (DESIGN.md 2절 danger. theme.ts에 아직 없음) */
export const DANGER = colors.danger;

/** 시안 input의 기본 placeholder 색 (크롬 기본값). */
export const PLACEHOLDER = '#757575';

/** MingCute 오른쪽 꺾쇠 (시안 '다음' 버튼 안). */

/** 시안에서 복사한 MingCute 경로. */
export const ICON_B = {
  mail: 'M20 4a2 2 0 0 1 1.995 1.85L22 6v12a2 2 0 0 1-1.85 1.995L20 20H4a2 2 0 0 1-1.995-1.85L2 18V6a2 2 0 0 1 1.85-1.995L4 4zm0 3.414-6.94 6.94a1.5 1.5 0 0 1-2.12 0L4 7.414V18h16zM18.586 6H5.414L12 12.586z',
  lock: 'M12 2a6 6 0 0 1 5.996 5.775L18 8h1a2 2 0 0 1 1.995 1.85L21 10v10a2 2 0 0 1-1.85 1.995L19 22H5a2 2 0 0 1-1.995-1.85L3 20V10a2 2 0 0 1 1.85-1.995L5 8h1a6 6 0 0 1 6-6m7 8H5v10h14zm-7 2a2 2 0 0 1 1.134 3.647l-.134.085V17a1 1 0 0 1-1.993.117L11 17v-1.268A2 2 0 0 1 12 12m0-8a4 4 0 0 0-4 4h8a4 4 0 0 0-4-4',
  key: 'M11.852 5.782a4.5 4.5 0 1 1 1.388 7.31 2.102 2.102 0 0 0-.837-.178H11.04c-.69 0-1.25.56-1.25 1.25v1.578H8.213c-.69 0-1.25.56-1.25 1.25v1.578H4.72v-1.414l5.356-5.355c.544-.544.68-1.296.55-1.931a4.495 4.495 0 0 1 1.226-4.088m7.778-1.414A6.5 6.5 0 0 0 8.666 10.27a.21.21 0 0 1-.006.118l-5.5 5.5a1.5 1.5 0 0 0-.44 1.061v2.611c0 .558.452 1.01 1.01 1.01h3.983c.69 0 1.25-.56 1.25-1.25v-1.578h1.578c.69 0 1.25-.56 1.25-1.25v-1.578h.61c.002 0 .016.002.042.013a6.502 6.502 0 0 0 7.187-10.56Zm-4.95 4.95a1.5 1.5 0 1 0 2.122-2.122 1.5 1.5 0 0 0-2.122 2.121Z',
  user: 'M12 13c2.396 0 4.575.694 6.178 1.672.8.488 1.484 1.064 1.978 1.69.486.615.844 1.351.844 2.138 0 .845-.411 1.511-1.003 1.986-.56.45-1.299.748-2.084.956-1.578.417-3.684.558-5.913.558s-4.335-.14-5.913-.558c-.785-.208-1.524-.506-2.084-.956C3.41 20.01 3 19.345 3 18.5c0-.787.358-1.523.844-2.139.494-.625 1.177-1.2 1.978-1.69C7.425 13.695 9.605 13 12 13m0 2c-2.023 0-3.843.59-5.136 1.379-.647.394-1.135.822-1.45 1.222-.324.41-.414.72-.414.899 0 .122.037.251.255.426.249.2.682.407 1.344.582C7.917 19.858 9.811 20 12 20c2.19 0 4.083-.143 5.4-.492.663-.175 1.096-.382 1.345-.582.218-.175.255-.304.255-.426 0-.18-.09-.489-.413-.899-.316-.4-.804-.828-1.451-1.222C15.843 15.589 14.023 15 12 15m0-13a5 5 0 1 1 0 10 5 5 0 0 1 0-10m0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  // MingCute pencil_line (프로필 사진 고르기 버튼)
  pencil: 'M16.035 3.015a3 3 0 0 1 4.099-.135l.144.135.707.707a3 3 0 0 1 .135 4.098l-.135.144L9.773 19.177a1.5 1.5 0 0 1-.562.354l-.162.047-4.454 1.028a1.001 1.001 0 0 1-1.22-1.088l.02-.113 1.027-4.455a1.5 1.5 0 0 1 .29-.598l.111-.125zm-.707 3.535-8.99 8.99-.636 2.758 2.758-.637 8.99-8.99-2.122-2.12Zm3.536-2.121a1 1 0 0 0-1.32-.083l-.094.083-.708.707 2.122 2.121.707-.707a1 1 0 0 0 .083-1.32l-.083-.094z',
  camera: 'M2 6a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3zm3-1a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1zm11 2a1 1 0 0 1 1-1h1a1 1 0 1 1 0 2h-1a1 1 0 0 1-1-1m-7 5a3 3 0 1 1 6 0 3 3 0 0 1-6 0m3-5a5 5 0 1 0 0 10 5 5 0 0 0 0-10',
} as const;

// ── 공통: 오류 한 줄 ─────────────────────────────────────────────────
/** 오류 문구. 비어 있으면 아무것도 그리지 않는다. 스크린리더가 바로 읽는다. */
export function ErrorLine({ children, align }: { children?: string | null; align?: 'center' }) {
  if (!children) return null;
  return <Txt accessibilityLiveRegion="polite" size={13} color={DANGER} align={align} style={{ lineHeight: 18 }}>{children}</Txt>;
}

/** 글자만 있는 보조 버튼 (시안 '나중에 하겠습니다', '캐릭터 다시 고르기'). 높이 44. */
export function QuietLink({ label, onPress, to, underline, disabled }: {
  label: string; onPress?: () => void; to?: ScreenName; underline?: boolean; disabled?: boolean;
}) {
  return (
    <Tap to={to} onPress={onPress} label={label} disabled={disabled}
      style={{ height: 44, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.5 : 1 }}>
      <Txt size={14} color={colors.textSecondary} style={underline ? { textDecorationLine: 'underline' } : undefined}>{label}</Txt>
    </Tap>
  );
}

// ── 소개 1~3 ─────────────────────────────────────────────────────────
/** 소개 그림 뒤 라임 빛 (시안 240×240 radial-gradient(circle, rgba(185,253,80,.22), 투명 70%)). */
function IntroGlow() {
  // 정사각형 안 circle의 기본 크기는 farthest-corner = 120 × √2
  const r = 120 * Math.SQRT2;
  return (
    <Svg width={240} height={240} style={{ position: 'absolute', left: 75, top: 120 }}>
      <Defs>
        <RadialGradient id="introGlow" cx={120} cy={120} r={r} fx={120} fy={120} gradientUnits="userSpaceOnUse">
          <Stop offset={0} stopColor={colors.accent} stopOpacity={0.22} />
          <Stop offset={0.7} stopColor={colors.accent} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={120} cy={120} r={120} fill="url(#introGlow)" />
    </Svg>
  );
}

/** 소개 화면 틀: 위쪽 기능 그림(폰 화면 + 떠 있는 태그) + 큰 제목·설명 + 아래 줄(건너뛰기 · 페이지 점 · 다음). */
// 2026-12-06 이시은 요청(참고 이미지 6): 소개마다 앱 기능을 폰 화면 그림으로 보여 주고, 그 위에 태그 카드를 띄운다.
// 아래 줄은 '건너뛰기'(회원가입으로) · 점 · '다음'(마지막 장은 '시작하기' → 회원가입). 로그인 링크는 그 위에 둔다.
// 소개 화면은 2초마다 다음 장으로 넘어가고, 옆으로 밀어도 넘어간다 (2026-12-05 이시은 요청).
// 바뀔 때는 Push로 넘어간다: 새 장이 옆에서 밀려 들어오는 동안 이전 장은 반대쪽으로 밀려 나가 검은 틈이 생기지 않는다
// (다음 장은 오른쪽에서, 이전 장은 왼쪽에서). 아래 줄(건너뛰기·점·다음)과 로그인 링크는 제자리에 둔다 (2026-12-06 이시은 요청).
const INTRO_AUTO_MS = 2000;
const INTRO_ENTER_MS = 750; // 2026-12-06: 조금 더 느리게 (520 → 750)
const INTRO_SWIPE_PX = 40;
const INTRO_PICTURE_H = 470;
// 웹에서 마우스로 글자 위를 밀 때 글자가 선택되며 밀기가 끊기지 않게 한다
const NO_SELECT = (Platform.OS === 'web' ? { userSelect: 'none' } : null) as StyleProp<ViewStyle>;
// 첫 소개(1)에서 2로 한 번 넘어가기 전에는 회원가입으로 가는 버튼을 막는다 (2026-12-06 이시은 요청). 앱을 켤 때마다 처음부터.
let introAdvanced = false;
// 방금 보던 소개 장. 다음 장이 열릴 때 이 장을 반대쪽으로 밀어 내보내려고 기억한다 (소개 장마다 화면이 따로라 이전 장이 바로 사라지기 때문)
type IntroContent = { page: number; title: string; desc: string; children: ReactNode };
let lastIntro: IntroContent | null = null;

/** 소개 한 장에서 움직이는 부분: 기능 카드 · 제목 · 설명 */
function IntroSlide({ title, desc, children, onPicture }: { title: string; desc: string; children: ReactNode; onPicture?: () => void }) {
  return (
    <>
      {/* 기능 그림 (누르면 다음 소개) */}
      <View
        accessible={!!onPicture} accessibilityRole="button" accessibilityLabel="다음 소개 보기" onAccessibilityTap={onPicture}
        style={{ position: 'absolute', left: 0, top: 0, width: 390, height: INTRO_PICTURE_H }}
      >
        <IntroGlow />
        {children}
      </View>
      {/* 제목·설명 */}
      <View style={{ position: 'absolute', left: 24, right: 24, top: 500, alignItems: 'center', gap: 14 }}>
        <Txt accessibilityRole="header" w={700} size={28} lh={1.3} ls={-0.5} align="center">{title}</Txt>
        <Txt size={15} color={colors.textSecondary} align="center" style={{ lineHeight: 23 }}>{desc}</Txt>
      </View>
    </>
  );
}

export function IntroFrame({ next, prev, page, title, desc, children }: {
  next: ScreenName; prev: ScreenName; page: 0 | 1 | 2; title: string; desc: string; children: ReactNode;
}) {
  const go = useGo();
  if (page > 0) introAdvanced = true;
  const signupLocked = page === 0 && !introAdvanced;
  const last = page === 2;
  const { dir } = useLocalSearchParams<{ dir?: string }>();
  // Push: 새 장은 옆에서 들어오고 이전 장(ghost)은 반대쪽으로 나간다. 0 → 1로 함께 움직인다
  const { width: winW } = useWindowDimensions();
  const W = Math.min(winW, 390) + 20;
  const sign = dir === 'prev' ? -1 : 1;
  const ghost = useRef(lastIntro && lastIntro.page !== page ? lastIntro : null).current;
  lastIntro = { page, title, desc, children };
  const slide = useRef(new Animated.Value(ghost ? 0 : 1)).current;
  useEffect(() => {
    if (!ghost) return;
    let alive = true;
    void AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((reduce: boolean) => {
      if (!alive) return;
      if (reduce) { slide.setValue(1); return; }
      Animated.timing(slide, { toValue: 1, duration: INTRO_ENTER_MS, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start();
    });
    return () => { alive = false; };
  }, [ghost, slide]);
  // 쌓여 있는 다른 화면(회원가입 등) 위에서 타이머가 화면을 바꾸지 않도록, 이 화면이 보일 때만 센다
  useFocusEffect(useCallback(() => {
    const t = setTimeout(() => go(next, undefined, { replace: true }), INTRO_AUTO_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [next]));
  // 왼쪽으로 밀면 다음 장, 오른쪽으로 밀면 이전 장 (세로 움직임은 무시)
  const swipe = useMemo(() => PanResponder.create({
    // 글자 위(누를 것이 없는 곳)에서 시작한 터치는 이 틀이 받는다. 버튼·그림 위에서 시작했으면 버튼이 먼저 받고,
    // 가로로 충분히 움직이면 아래 Capture로 이 틀이 넘겨받는다.
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    onPanResponderRelease: (_, g) => {
      if (g.dx <= -INTRO_SWIPE_PX) go(next, undefined, { replace: true });
      else if (g.dx >= INTRO_SWIPE_PX) go(prev, { dir: 'prev' }, { replace: true });
      // 거의 움직이지 않았으면 탭: 그림 영역을 누르면 다음 장. 화면은 창 맨 위에서 시작한다
      else if (Math.abs(g.dx) < 8 && Math.abs(g.dy) < 8 && g.y0 < INTRO_PICTURE_H) go(next, undefined, { replace: true });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [next, prev]);
  return (
    <Screen>
      <View {...swipe.panHandlers} style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }, NO_SELECT]}>
      {/* 이전 장: 반대쪽으로 밀려 나간다 (누를 수 없음) */}
      {ghost && (
        <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
          style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [0, -sign * W] }) }] }}>
          <IntroSlide title={ghost.title} desc={ghost.desc}>{ghost.children}</IntroSlide>
        </Animated.View>
      )}
      {/* 지금 장: 옆에서 밀려 들어온다 */}
      <Animated.View pointerEvents="box-none"
        style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [sign * W, 0] }) }] }}>
        <IntroSlide title={title} desc={desc} onPicture={() => go(next, undefined, { replace: true })}>{children}</IntroSlide>
      </Animated.View>

      {/* 로그인 (제자리 고정) */}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 84, height: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
        <Txt size={13} color={colors.textTertiary}>이미 계정이 있습니까?</Txt>
        <Tap to="SignIn" label="로그인" style={{ height: 40, justifyContent: 'center' }}>
          <Txt w={600} size={13} style={{ textDecorationLine: 'underline' }}>로그인</Txt>
        </Tap>
      </View>

      {/* 아래 줄: 건너뛰기 · 페이지 점 · 다음 */}
      <View style={{ position: 'absolute', left: 12, right: 12, bottom: 24, height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Tap to="Login" label="건너뛰고 회원가입" disabled={signupLocked} style={{ minWidth: 88, height: 48, paddingHorizontal: 12, justifyContent: 'center' }}>
          <Txt w={600} size={16} color={signupLocked ? colors.textDisabled : colors.accent}>건너뛰기</Txt>
        </Tap>
        {/* 페이지 인디케이터: 앞 장 점에서 지금 장 점으로 알약이 늘어나며 옮겨 간다 */}
        <PageDots count={3} page={page} from={dir === 'prev' ? Math.min(2, page + 1) : Math.max(0, page - 1)} />
        <Tap label={last ? '시작하기' : '다음'} onPress={() => (last ? go('Login') : go(next, undefined, { replace: true }))}
          style={{ minWidth: 88, height: 48, paddingHorizontal: 12, alignItems: 'flex-end', justifyContent: 'center' }}>
          <Txt w={600} size={16} color={colors.accent}>{last ? '시작하기' : '다음'}</Txt>
        </Tap>
      </View>
      </View>
    </Screen>
  );
}

/** 소개 그림의 폰 화면 (상태 표시줄 + 상단 바 + 내용). 시안 좌표 그대로 놓도록 위치·크기는 고정 */
export function PhoneMock({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <View style={{ position: 'absolute', left: 80, top: 70, width: 230, height: 330, borderRadius: 34, backgroundColor: '#0B0B0C', borderWidth: 6, borderColor: '#1C1C1E', overflow: 'hidden' }}>
      {/* 상태 표시줄 */}
      <View style={{ height: 30, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Txt w={600} size={10}>9:41</Txt>
        <View style={{ width: 54, height: 16, borderRadius: 999, backgroundColor: '#000000' }} />
        <View style={{ flexDirection: 'row', gap: 2 }}>
          {[6, 8, 10].map((h) => <View key={h} style={{ width: 3, height: h, borderRadius: 1, backgroundColor: '#FFFFFF', alignSelf: 'flex-end' }} />)}
        </View>
      </View>
      {/* 상단 바 */}
      <View style={{ height: 34, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 6, borderBottomWidth: 1, borderBottomColor: '#2C2C2E' }}>
        <Icon d={ICON.back} size={14} color="#FFFFFF" />
        <Txt w={600} size={12} style={{ flex: 1, textAlign: 'center', marginRight: 20 }}>{title}</Txt>
      </View>
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}

/** 폰 그림 위에 떠 있는 태그 카드 (참고 이미지 6의 '#원격근무') */
export function FloatTag({ left, top, label, rotate = 0 }: { left: number; top: number; label: string; rotate?: number }) {
  return (
    <View style={{
      position: 'absolute', left, top, height: 42, paddingHorizontal: 16, borderRadius: 10, backgroundColor: '#1C1C1E',
      borderWidth: 0.5, borderColor: 'rgba(255, 255, 255, 0.12)', justifyContent: 'center', transform: [{ rotate: `${rotate}deg` }],
      shadowColor: '#000000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.6, shadowRadius: 14, elevation: 10,
    }}>
      <Txt w={700} size={14} color={colors.accent}>{label}</Txt>
    </View>
  );
}

/** 소개 2의 캐릭터 동그라미 (3px 테두리 링 + 그림자, 안에 캐릭터 위쪽만). */
export function Avatar({ left, top, size: s, ring, src }: { left: number; top: number; size: number; ring: string; src: 'char_boy_chibi' | 'char_girl_chibi' }) {
  return (
    <View
      style={{
        position: 'absolute', left: left - 3, top: top - 3, width: s + 6, height: s + 6, borderRadius: 999, backgroundColor: ring,
        alignItems: 'center', justifyContent: 'center',
        shadowColor: '#000000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.5, shadowRadius: 14, elevation: 8,
      }}
    >
      <View style={{ width: s, height: s, borderRadius: 999, backgroundColor: colors.surface2, overflow: 'hidden' }}>
        <Img src={src} fit="cover" style={{ width: s, height: s * 1.6 }} />
      </View>
    </View>
  );
}

// ── 가입 단계 (생년월일·성별) ─────────────────────────────────────────

/** 가입 단계 제목 + 설명 (설명 앞부분 라임 강조). */
export function SignupTitle({ title, accent, rest }: { title: string; accent: string; rest: string }) {
  return (
    <View style={{ position: 'absolute', left: 20, top: 336, width: 260, gap: 8 }}>
      <Txt accessibilityRole="header" face="display" size={24} style={{ width: 273 }}>{title}</Txt>
      <Txt size={14} color={colors.textSecondary} lh={1.5}>
        <Txt size={14} color={colors.accent}>{accent}</Txt>{rest}
      </Txt>
    </View>
  );
}

// ── 생년월일 휠 ──────────────────────────────────────────────────────
// 시안: 7줄, 가운데(4번째) 줄이 선택. 줄마다 높이·폭·글자 크기가 다르다 (원통처럼 보이게).
// 2026-12-02: 시안의 '양 끝 정렬'(space-between)은 가운데 칸 위치가 양옆 글자 폭(Jan·May…)에 따라 바뀌어 흔들렸다.
// → 줄 폭은 시안 그대로 두고, 월은 왼쪽 끝·일은 정가운데·연도는 오른쪽 끝에 고정한다 (글자 폭과 관계없이 위치가 같다).
const WHEEL_ROWS: { h: number; w: number; fs: number; color: string; bold?: boolean }[] = [
  { h: 22, w: 141, fs: 13, color: colors.textTertiary },
  { h: 28, w: 158, fs: 14, color: colors.textTertiary },
  { h: 34, w: 176, fs: 18, color: colors.textSecondary },
  { h: 40, w: 206, fs: 22, color: colors.text, bold: true },
  { h: 34, w: 176, fs: 18, color: colors.textSecondary },
  { h: 28, w: 158, fs: 14, color: colors.textTertiary },
  { h: 22, w: 141, fs: 13, color: colors.textTertiary },
];
const WHEEL_TOPS = WHEEL_ROWS.reduce<number[]>((acc, r, i) => [...acc, (acc[i] ?? 0) + r.h], [0]); // 줄 시작 y (마지막 = 전체 높이)
const WHEEL_H = WHEEL_TOPS[WHEEL_ROWS.length];
const WHEEL_STEP = 28; // 이만큼 끌면 한 칸 넘어간다
const WHEEL_MID = 3; // 선택 줄
const WHEEL_W = 390; // 시안 프레임 폭. 휠은 이 폭 안에서 가운데 정렬
// 칸별 터치 영역 (시안 좌표): 월 | 일 | 연도
const TOUCH = [{ left: 40, width: 121 }, { left: 161, width: 68 }, { left: 229, width: 121 }];
// 직접 입력칸 (선택 줄 폭 206, 가운데 195 기준): 월은 왼쪽 끝, 일은 가운데, 연도는 오른쪽 끝
const MID_LEFT = (WHEEL_W - WHEEL_ROWS[3].w) / 2;
const INPUT = [{ left: MID_LEFT - 6, width: 64 }, { left: WHEEL_W / 2 - 26, width: 52 }, { left: MID_LEFT + WHEEL_ROWS[3].w - 66, width: 72 }];
const ALIGN = ['left', 'center', 'right'] as const;
const DOUBLE_TAP_MS = 300;

/** 휠 한 칸의 값 목록과 현재 위치. parse: 직접 입력한 글자 → 값 위치 (없으면 숫자와 같은 값을 찾음) */
export type WheelCol = { label: string; values: string[]; index: number; onChange: (index: number) => void; parse?: (text: string) => number | null };

/** 휠 한 칸의 터치 영역: 위아래로 끌거나 위·아래 줄을 누르면 값이 바뀌고, 두 번 누르면 직접 입력한다. 스크린리더는 위·아래로 쓸어 바꾼다. */
function WheelTouch({ col, style, onEdit }: { col: WheelCol; style: StyleProp<ViewStyle>; onEdit: () => void }) {
  const latest = useRef(col);
  latest.current = col;
  const idx = useRef(col.index);
  idx.current = col.index;
  const edit = useRef(onEdit);
  edit.current = onEdit;
  const applied = useRef(0);
  const startY = useRef(0);
  const lastTap = useRef(0);

  const responder = useMemo(() => {
    const set = (i: number) => {
      const { values, onChange } = latest.current;
      const next = Math.max(0, Math.min(values.length - 1, i));
      if (next !== idx.current) { idx.current = next; onChange(next); }
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => { applied.current = 0; startY.current = e.nativeEvent.locationY; },
      onPanResponderMove: (_, g) => {
        const steps = Math.round(-g.dy / WHEEL_STEP);
        if (steps !== applied.current) { set(idx.current + steps - applied.current); applied.current = steps; }
      },
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dy) >= 6 || applied.current !== 0) { lastTap.current = 0; return; }
        const now = Date.now();
        if (now - lastTap.current < DOUBLE_TAP_MS) { lastTap.current = 0; edit.current(); return; } // 두 번 누름 → 직접 입력
        lastTap.current = now;
        // 누른 줄로 옮긴다
        const row = WHEEL_TOPS.findIndex((top, i) => i < WHEEL_ROWS.length && startY.current >= top && startY.current < WHEEL_TOPS[i + 1]);
        if (row >= 0 && row !== WHEEL_MID) set(idx.current + row - WHEEL_MID);
      },
    });
  }, []);

  return (
    <View
      {...responder.panHandlers}
      style={style}
      accessible accessibilityRole="adjustable" accessibilityLabel={col.label} accessibilityValue={{ text: col.values[col.index] }}
      accessibilityHint="두 번 누르면 직접 입력할 수 있습니다"
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }, { name: 'activate' }]}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'activate') { edit.current(); return; }
        const next = col.index + (e.nativeEvent.actionName === 'increment' ? 1 : -1);
        if (next >= 0 && next < col.values.length) col.onChange(next);
      }}
    />
  );
}

/** 직접 입력한 글자를 값 위치로 바꾼다. 못 찾으면 null. */
function parseWheel(col: WheelCol, text: string): number | null {
  const t = text.trim();
  if (!t) return null;
  if (col.parse) return col.parse(t);
  const exact = col.values.indexOf(String(Number(t)));
  return exact >= 0 ? exact : null;
}

/** 시안 'AgeStep'의 날짜 휠 (월·일·연도). top은 시안 위치 (452). 선택 줄 배경은 화면에서 따로 그린다. */
export function DateWheel({ cols, top }: { cols: [WheelCol, WheelCol, WheelCol]; top: number }) {
  const [editing, setEditing] = useState<number | null>(null);
  const [text, setText] = useState('');
  const open = (ci: number) => { setText(''); setEditing(ci); };
  const commit = () => {
    if (editing == null) return;
    const i = parseWheel(cols[editing], text);
    if (i != null) cols[editing].onChange(i);
    setEditing(null);
  };
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top, height: WHEEL_H, alignItems: 'center' }}>
      <View style={{ width: WHEEL_W, height: WHEEL_H }}>
        {WHEEL_ROWS.map((r, i) => (
          <View key={i} pointerEvents="none" style={{ height: r.h, width: r.w, alignSelf: 'center' }}>
            {cols.map((c, ci) => {
              const v = c.values[c.index + i - WHEEL_MID];
              const hidden = v == null || (i === WHEEL_MID && editing === ci);
              return (
                // 칸마다 줄 전체를 덮고 왼쪽·가운데·오른쪽으로만 붙인다 → 다른 칸 글자 폭이 위치에 영향을 주지 않는다
                <View key={ci} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, justifyContent: 'center' }}>
                  <Txt w={r.bold ? 600 : 400} size={r.fs} color={r.color} align={ALIGN[ci]} style={hidden ? { opacity: 0 } : undefined}>
                    {v ?? c.values[c.index]}
                  </Txt>
                </View>
              );
            })}
          </View>
        ))}

        {/* 칸별 터치 영역 (월 | 일 | 연도) */}
        {cols.map((c, ci) => (
          <WheelTouch key={ci} col={c} onEdit={() => open(ci)} style={{ position: 'absolute', top: 0, height: WHEEL_H, ...TOUCH[ci] }} />
        ))}

        {/* 직접 입력 (두 번 누른 칸의 선택 줄 자리) */}
        {editing != null && (
          <TextInput
            autoFocus value={text} onChangeText={setText} onSubmitEditing={commit} onBlur={commit}
            keyboardType="number-pad" returnKeyType="done" maxLength={editing === 2 ? 4 : 2}
            placeholder={editing === 0 ? String(cols[0].index + 1) : cols[editing].values[cols[editing].index]}
            placeholderTextColor={colors.textTertiary}
            accessibilityLabel={`${cols[editing].label} 직접 입력`}
            style={{
              position: 'absolute', top: WHEEL_TOPS[WHEEL_MID], height: WHEEL_ROWS[WHEEL_MID].h, ...INPUT[editing],
              textAlign: 'center', fontSize: 22, color: colors.text, fontFamily: familyOf('body', 600),
              borderRadius: 8, borderWidth: 1.5, borderColor: colors.accent, backgroundColor: colors.surface2, padding: 0,
            }}
          />
        )}
      </View>
    </View>
  );
}

// ── 온보딩 질문 1~3 ──────────────────────────────────────────────────
/** 온보딩 질문 화면 틀: 진행 막대 + (뒤로) + 제목·설명 + 선택 카드들 + 다음 버튼. */
// ── 온보딩 진행 막대 (2026-12-06 이시은 요청) ──
// 생년월일·성별은 진행 표시 없이 뒤로가기만 둔다. 온보딩 질문 1~3과 프로필 설정에만 막대를 둔다 (캐릭터 고르기는 진행 원).
// 순서: 1~3 온보딩 질문 → 4 프로필. 막대는 (단계 − 1) / 4 이라 질문 1은 0%에서 시작한다.
// 위치: 뒤로가기 버튼(top 48, 44px) 바로 아래에 화면 폭 가득 길게. 두께 10.
export const SIGNUP_STEPS = 4;
let lastSignupStep = 0;
const stepPct = (step: number) => Math.max(0, Math.min(1, (step - 1) / SIGNUP_STEPS)) * 100;

export function SignupTopBar({ step, fallback }: { step: number; fallback: ScreenName }) {
  const v = useRef(new Animated.Value(stepPct(lastSignupStep || step))).current;
  useFocusEffect(useCallback(() => {
    lastSignupStep = step;
    Animated.timing(v, { toValue: stepPct(step), duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [step, v]));
  return (
    <>
      <BackButton fallback={fallback} />
      <View
        accessible accessibilityRole="progressbar" accessibilityLabel={`온보딩 ${SIGNUP_STEPS}단계 중 ${step}단계`}
        style={{ position: 'absolute', left: 20, right: 20, top: 104, height: 10, borderRadius: 999, backgroundColor: colors.surface2, overflow: 'hidden' }}
      >
        <Animated.View style={{ width: v.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }), height: '100%', borderRadius: 999, backgroundColor: colors.accent }} />
      </View>
    </>
  );
}

export function OnboardFrame({ step, backTo, title, desc, next, nextLabel, options, selected, onToggle, multi, onNext }: {
  /** 가입 진행 단계 (SignupTopBar) */
  step: number; backTo: ScreenName; title: string; desc: string; next: ScreenName; nextLabel: string; onNext?: () => void;
  options: { title: string; desc: string }[]; selected: string[]; onToggle: (title: string) => void; multi?: boolean;
}) {
  return (
    <Screen>
      <SignupTopBar step={step} fallback={backTo} />

      {/* 제목·설명 */}
      <View style={{ position: 'absolute', left: 20, right: 20, top: 140, gap: 8 }}>
        <Txt accessibilityRole="header" face="display" size={24} style={{ lineHeight: 31.2 }}>{title}</Txt>
        <Txt size={14} color={colors.textSecondary} lh={1.5}>{desc}</Txt>
      </View>

      {/* 선택 카드 */}
      <View accessibilityRole={multi ? undefined : 'radiogroup'} style={{ position: 'absolute', left: 20, right: 20, top: 286, gap: 10 }}>
        {options.map((o) => {
          const checked = selected.includes(o.title);
          return (
            <Pressable
              key={o.title}
              accessibilityRole={multi ? 'checkbox' : 'radio'} accessibilityState={{ checked }} accessibilityLabel={`${o.title}, ${o.desc}`}
              onPress={() => onToggle(o.title)}
              style={({ pressed }) => ({
                minHeight: 64, paddingVertical: 14, paddingHorizontal: 18, borderRadius: 18,
                borderWidth: checked ? 2 : 1.5, borderColor: checked ? colors.accent : colors.border,
                backgroundColor: checked ? colors.surface : 'transparent',
                flexDirection: 'row', alignItems: 'center', gap: 14, opacity: pressed ? 0.7 : 1,
              })}
            >
              <View style={{ flexGrow: 1, flexShrink: 1, gap: 3 }}>
                <Txt w={700} size={14}>{o.title}</Txt>
                <Txt size={13} color={colors.textSecondary} style={{ lineHeight: 18.2 }}>{o.desc}</Txt>
              </View>
              {checked ? (
                <View style={{ width: 24, height: 24, borderRadius: 7, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon d={ICON.check} size={14} color="#000000" />
                </View>
              ) : (
                <View style={{ width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, borderColor: colors.textDisabled }} />
              )}
            </Pressable>
          );
        })}
      </View>

      {/* 다음 버튼 */}
      <View style={{ position: 'absolute', left: 20, right: 20, bottom: 48, alignItems: 'center' }}>
        {/* 하나 이상 골라야 넘어갈 수 있다 */}
        <PrimaryButton to={next} label={nextLabel} onPress={onNext} disabled={selected.length === 0} />
      </View>
    </Screen>
  );
}

/** 온보딩 질문 선택 상태. multi가 아니면 하나만 고른다. 서버로 보내지 않는다 (받는 API 없음). */
export function useChoices(initial: string[], multi: boolean) {
  const [selected, setSelected] = useState<string[]>(initial);
  const toggle = (title: string) => setSelected((prev) => (
    prev.includes(title) ? prev.filter((t) => t !== title) : multi ? [...prev, title] : [title]
  ));
  return { selected, toggle };
}

// ── 로그인·회원가입 입력칸 ────────────────────────────────────────────
/** 시안 로그인·회원가입 입력칸: 13px 굵은 라벨 + 44px 칸(radius 10, 검정 + 회색 테두리). password면 오른쪽에 보기 버튼. 오류면 빨간 테두리 + 문구. */
export function LabeledInput({ label, password, error, ...input }: TextInputProps & { label: string; password?: boolean; error?: string | null }) {
  const [shown, setShown] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      <Txt w={700} size={13}>{label}</Txt>
      <View>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={PLACEHOLDER}
          secureTextEntry={password && !shown}
          {...input}
          style={{
            width: '100%', height: 52, paddingLeft: 16, paddingRight: password ? 48 : 16, paddingVertical: 0, borderRadius: 10,
            backgroundColor: colors.surface, color: colors.text, fontFamily: familyOf('body', 400), fontSize: 14,
            ...(error ? { borderWidth: 1, borderColor: DANGER } : { borderWidth: 1, borderColor: colors.border }),
          } as never}
        />
        {password && (
          <Tap label={shown ? '비밀번호 숨기기' : '비밀번호 보기'} onPress={() => setShown((v) => !v)}
            style={{ position: 'absolute', right: 4, top: 4, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Icon d={ICON.eyeOff} size={20} color={shown ? colors.accent : colors.textTertiary} />
          </Tap>
        )}
      </View>
      <ErrorLine>{error}</ErrorLine>
    </View>
  );
}

/**
 * Apple·Google·카카오 동그라미 버튼 (56×56).
 * 연결된 API가 없어 누를 수 없는 모양(회색 글자·옅은 테두리)으로 두고 아래에 '준비 중'을 적는다 (2026-12-02).
 * 전에는 눌러도 되는 버튼처럼 보이다가 누르면 오류 문구가 떴다.
 */
export function SocialRow() {
  return (
    <View style={{ gap: 10, alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 16 }}>
        {[['Apple', 'Apple 로그인, 준비 중'], ['Google', 'Google 로그인, 준비 중'], ['카카오', '카카오 로그인, 준비 중']].map(([label, a11y]) => (
          <Tap key={label} label={a11y} disabled
            style={{ width: 56, height: 56, borderRadius: 999, borderWidth: 1, borderColor: colors.surface2, alignItems: 'center', justifyContent: 'center' }}>
            <Txt w={700} size={13} color={colors.textDisabled}>{label}</Txt>
          </Tap>
        ))}
      </View>
      <Txt size={12} color={colors.textTertiary} align="center">간편 로그인은 준비 중이에요</Txt>
    </View>
  );
}

/** 구분선 + 가운데 글자 (시안 '또는 다른 방법으로 로그인'). */
export function OrDivider({ label, style }: { label: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 12 }, style]}>
      <View style={{ flexGrow: 1, height: 1, backgroundColor: colors.surface2 }} />
      <Txt size={13} color={colors.textTertiary}>{label}</Txt>
      <View style={{ flexGrow: 1, height: 1, backgroundColor: colors.surface2 }} />
    </View>
  );
}

// ── 비밀번호 찾기 ────────────────────────────────────────────────────
/** 비밀번호 찾기 3단계 진행 막대 (left 20, right 20, top 56). done = 라임으로 채운 칸 수. */
export function StepBar({ done }: { done: number }) {
  return (
    <View accessible accessibilityLabel={`비밀번호 찾기 3단계 중 ${done}단계`}
      style={{ position: 'absolute', left: 20, right: 20, top: 56, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={{ flex: 1, height: 4, borderRadius: 999, backgroundColor: i < done ? colors.accent : colors.surface2 }} />
      ))}
    </View>
  );
}

/** 단계 그림 자리 (left 20, top 148, 64×64). */
export function StepArt({ children }: { children: ReactNode }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 20, top: 148, width: 64, height: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start' }}>
      {children}
    </View>
  );
}

/** 단계 제목 + 설명 (top 228). 설명은 14px, line-height 1.6. */
export function StepTitle({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ position: 'absolute', left: 20, right: 20, top: 228, gap: 8 }}>
      <Txt accessibilityRole="header" face="display" size={24} style={{ lineHeight: 32 }}>{title}</Txt>
      <Txt size={14} color={colors.textSecondary} lh={1.6}>{children}</Txt>
    </View>
  );
}

/** 52px 알약 입력칸 (아이콘 + 입력 + 선택적 오른쪽 버튼). 입력 중이면 1.5px 라임 테두리, 아니면 검정 + 회색 테두리. */
export function PillField({ icon, placeholder, secure, right, focused: initialFocus, ...input }: TextInputProps & {
  icon: string; placeholder: string; secure?: boolean; right?: ReactNode; focused?: boolean;
}) {
  const [focused, setFocused] = useState(!!initialFocus);
  return (
    <View style={{
      height: 52, paddingLeft: 16, paddingRight: 4, borderRadius: 999, flexDirection: 'row', alignItems: 'center', gap: 10,
      ...(focused ? { borderWidth: 1.5, borderColor: colors.accent } : { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }),
    }}>
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none"><Path d={icon} fill={colors.textSecondary} fillRule="evenodd" /></Svg>
      <TextInput
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={PLACEHOLDER}
        secureTextEntry={secure}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        {...input}
        style={{ flexGrow: 1, flexShrink: 1, minWidth: 0, height: 44, paddingVertical: 0, paddingHorizontal: 2, color: colors.text, fontFamily: familyOf('body', 400), fontSize: 15, outlineStyle: 'none' } as never}
      />
      {right}
    </View>
  );
}

// ── 캐릭터 생성 ──────────────────────────────────────────────────────
/** 캐릭터 생성 위쪽 진행 원 (left 159, top 64, 72×72). dash = 라임 호 길이 (전체 201). */
const RING_LEN = 2 * Math.PI * 32; // 원 둘레 (≈201)
/** 캐릭터 생성 진행 원. dash(채울 길이)가 바뀌면 0.35초 동안 부드럽게 차오른다 (2026-12-02: 순간 이동 → 애니메이션). */
export function ProgressRing({ dash, label }: { dash: number; label: string }) {
  // 애니메이션 값을 숫자로 받아 다시 그린다 (Animated로 감싼 svg는 웹에서 collapsable 속성 경고가 남)
  const filled = useRef(new Animated.Value(dash)).current;
  const [shown, setShown] = useState(dash);
  useEffect(() => {
    const id = filled.addListener(({ value }) => setShown(value));
    return () => filled.removeListener(id);
  }, [filled]);
  useEffect(() => {
    Animated.timing(filled, { toValue: dash, duration: 350, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [dash, filled]);
  const offset = RING_LEN - Math.max(0, Math.min(RING_LEN, shown));
  return (
    <Svg width={72} height={72} viewBox="0 0 72 72" style={{ position: 'absolute', left: 159, top: 64 }} accessibilityRole="image" accessibilityLabel={label}>
      <Circle cx={36} cy={36} r={32} fill="none" stroke={colors.surface2} strokeWidth={5} />
      <Circle
        cx={36} cy={36} r={32} fill="none" stroke={colors.accent} strokeWidth={5} strokeLinecap="round"
        strokeDasharray={`${RING_LEN} ${RING_LEN}`} strokeDashoffset={offset} transform="rotate(-90 36 36)"
      />
      {/* 시안 svg의 stroke #141413 2px가 사람 모양에 상속됨 */}
      <Circle cx={36} cy={30} r={9} fill="#3A3A3C" stroke="#141413" strokeWidth={2} />
      <Path d="M20 52c3-8 9-12 16-12s13 4 16 12" fill="#3A3A3C" stroke="#141413" strokeWidth={2} />
    </Svg>
  );
}

/** 캐릭터 생성 제목 (top 160, 24px, line-height 1.4, 가운데). */
export function CharTitle() {
  return (
    <Txt accessibilityRole="header" face="display" size={24} lh={1.4} align="center" style={{ position: 'absolute', left: 20, right: 20, top: 160 }}>
      캐릭터 모습을 선택해 주십시오.{'\n'}어느 쪽이 마음에 드십니까?
    </Txt>
  );
}

/** 캐릭터 몇 번째인지 점 (top 660). */
export function CharDots({ active, count }: { active: number; count: number }) {
  return (
    <View accessible accessibilityLabel={`캐릭터 ${count}개 중 ${active + 1}번째`}
      style={{ position: 'absolute', left: 0, right: 0, top: 660, flexDirection: 'row', justifyContent: 'center', gap: 10 }}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={{ width: 8, height: 8, borderRadius: 999, backgroundColor: i === active ? colors.accent : '#3A3A3C' }} />
      ))}
    </View>
  );
}

/** 46px 사각 입력칸 (프로필 이름·초대 코드). 오류면 빨간 테두리. */
export function BoxInput({ error, style, ...input }: TextInputProps & { error?: boolean }) {
  return (
    <TextInput
      placeholderTextColor={PLACEHOLDER}
      {...input}
      style={[{
        height: 52, paddingHorizontal: 16, paddingVertical: 0, borderRadius: 10, borderWidth: 1, borderColor: error ? DANGER : colors.border,
        backgroundColor: colors.surface2, color: colors.text, fontFamily: familyOf('body', 400), fontSize: 16,
      }, style] as never}
    />
  );
}

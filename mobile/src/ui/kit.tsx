// 앱 공통 화면 부품 (디자인 인수 자료 design 2 기준). 모든 화면은 이 부품과 src/theme/theme.ts 토큰으로 그린다.
// 규칙: 색·크기는 src/theme/theme.ts 값을 쓰고, 시안에만 있는 값은 시안 숫자를 그대로 쓴다 (화면이 시안과 똑같아야 함).
import { useEffect, useRef, type ComponentProps, type ReactNode } from 'react';
import { Animated as RNAnimated, Easing as RNEasing, Image, Modal, Platform, Pressable, StyleSheet, ScrollView, Text, View, useWindowDimensions, type ImageStyle, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { colors, fonts, radius, size, space } from '../theme/theme';
import { ROUTES, type ScreenName } from './routes';
import Animated, { Easing, FadeIn, FadeInUp, ReduceMotion, SlideInDown } from 'react-native-reanimated';

// ── 움직임 (2026-12-02 이시은: 모든 움직임은 ease-out으로 부드럽게) ─────────────
/** 공통 ease-out 곡선: 빠르게 시작해 천천히 멈춘다. */
export const EASE_OUT = Easing.out(Easing.cubic);
/** 움직임 시간(ms). 눌림은 짧게, 팝업 등장은 조금 길게. */
export const DURATION = { press: 90, release: 200, enter: 280 } as const;

/**
 * 팝업·시트가 나타날 때 ease-out으로 올라오며 보이게 한다.
 * card = 가운데 팝업(살짝 올라오며 나타남), sheet = 아래 시트(화면 아래에서 밀려 올라옴), fade = 제자리에서 나타남.
 * 기기의 '동작 줄이기' 설정을 따른다 (ReduceMotion.System).
 */
const ENTER = {
  card: FadeInUp.duration(DURATION.enter).easing(EASE_OUT).reduceMotion(ReduceMotion.System),
  sheet: SlideInDown.duration(DURATION.enter + 40).easing(EASE_OUT).reduceMotion(ReduceMotion.System),
  fade: FadeIn.duration(DURATION.enter).easing(EASE_OUT).reduceMotion(ReduceMotion.System),
} as const;
export function PopIn({ kind = 'card', ...rest }: ComponentProps<typeof Animated.View> & { kind?: keyof typeof ENTER }) {
  return <Animated.View entering={ENTER[kind]} {...rest} />;
}

export { colors, fonts, radius, size, space };

/** 시안 기준 화면 크기 (390 × 844). */
export const FRAME = size.screen;

// ── 글꼴 ──────────────────────────────────────────────────────────────
// 2026-12-06: 모든 글자를 IBM Plex Sans KR로 (400/500/600/700. 800·900은 700 파일로).
// 안드로이드는 사용자 글꼴에 fontWeight를 같이 주면 시스템 글꼴로 바뀌므로, 굵기는 글꼴 파일로만 고른다.
export type Weight = 400 | 500 | 600 | 700 | 800 | 900;
export type Face = 'body' | 'display' | 'logo';

export function familyOf(face: Face = 'body', w: Weight = 400): string {
  if (face === 'display') return fonts.display;
  if (face === 'logo') return fonts.logo;
  if (w >= 700) return fonts.bold;
  if (w >= 600) return fonts.semibold;
  if (w >= 500) return fonts.medium;
  return fonts.regular;
}

type TxtProps = TextProps & {
  /** 시안 font-weight. 기본 400 */
  w?: Weight;
  /** 'display' = 제목·큰 숫자(IBM Plex Sans KR Bold), 'logo' = 로고 */
  face?: Face;
  /** 시안 font-size (px). 기본 14 */
  size?: number;
  /** 시안 color. 기본 흰색 */
  color?: string;
  /** 시안 line-height 배수(1.5 등). 숫자 그대로 px로 주려면 style.lineHeight */
  lh?: number;
  /** 시안 letter-spacing (px) */
  ls?: number;
  align?: TextStyle['textAlign'];
  style?: StyleProp<TextStyle>;
  children?: ReactNode;
};

/** 시안의 span·p·h1·label 등 모든 글자. 글자는 반드시 이 안에. */
export function Txt({ w = 400, face = 'body', size: fs = 14, color = colors.text, lh, ls, align, style, children, ...rest }: TxtProps) {
  return (
    <Text
      {...rest}
      style={[
        { fontFamily: familyOf(face, w), fontSize: fs, color, includeFontPadding: false },
        lh != null && { lineHeight: Math.round(fs * lh) },
        ls != null && { letterSpacing: ls },
        align && { textAlign: align },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

// ── 화면 틀 ────────────────────────────────────────────────────────────
/**
 * 시안의 390×844 프레임. 자식 블록은 시안처럼 position: 'absolute'와 top/left/right/bottom으로 놓는다.
 * 폰 높이가 844보다 작으면 세로 스크롤해서 블록끼리 겹치지 않게 한다. 크면 화면 높이에 맞춰 bottom 기준 블록이 바닥에 붙는다.
 */
export function Screen({ children, bg = colors.bg, style }: { children: ReactNode; bg?: string; style?: StyleProp<ViewStyle> }) {
  const { height } = useWindowDimensions();
  const h = Math.max(height, FRAME.height);
  const body = <View style={[{ height: h, backgroundColor: bg, overflow: 'hidden' }, style]}>{children}</View>;
  if (height >= FRAME.height) return <View style={{ flex: 1, backgroundColor: bg }}>{body}</View>;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: bg }} bounces={false} showsVerticalScrollIndicator={false}>
      {body}
    </ScrollView>
  );
}

// ── 이동 ──────────────────────────────────────────────────────────────
/** 경로 매개변수 ([id] 등). */
export type Params = Record<string, string>;

/** 화면 이름으로 이동한다. replace면 뒤로가기로 돌아오지 않는다. */
export function useGo() {
  const router = useRouter();
  return (to: ScreenName, params?: Params, opts?: { replace?: boolean }) => {
    const href = { pathname: ROUTES[to], params } as never;
    if (opts?.replace) router.replace(href);
    else router.navigate(href);
  };
}

const AnimatedPressable = RNAnimated.createAnimatedComponent(Pressable);

/** 시안 <a href="X.html"> / 버튼. to가 없으면 onPress만 실행한다 (시안의 href="#"). */
export function Tap({ to, params, replace, onPress, style, children, label, disabled, pressScale }: {
  to?: ScreenName; params?: Params; replace?: boolean; onPress?: () => void;
  style?: StyleProp<ViewStyle>; children?: ReactNode; label?: string; disabled?: boolean;
  /** 누를 때 살짝 작아지는 비율 (버튼용 마이크로 인터랙션, 예: 0.96). 없으면 옅어지기만 한다 */
  pressScale?: number;
}) {
  const go = useGo();
  // 누르면 0.7까지 빠르게 옅어지고, 떼면 ease-out으로 천천히 돌아온다 (전에는 눌림이 즉시 깜박였음).
  const press = useRef(new RNAnimated.Value(1)).current;
  const base = (StyleSheet.flatten(style)?.opacity as number | undefined) ?? 1;
  const animateTo = (v: number, ms: number) => RNAnimated.timing(press, { toValue: v, duration: ms, easing: RNEasing.out(RNEasing.cubic), useNativeDriver: Platform.OS !== 'web' }).start();
  return (
    <AnimatedPressable
      onPressIn={() => animateTo(0.7, DURATION.press)}
      onPressOut={() => animateTo(1, DURATION.release)}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={() => {
        onPress?.();
        if (to) go(to, params, { replace });
      }}
      style={[style as ViewStyle, {
        opacity: base === 1 ? press : RNAnimated.multiply(press, base),
        ...(pressScale ? { transform: [{ scale: press.interpolate({ inputRange: [0.7, 1], outputRange: [pressScale, 1] }) }] } : null),
      }]}
    >
      {children}
    </AnimatedPressable>
  );
}

// ── 아이콘 (MingCute) ──────────────────────────────────────────────────
/** 시안 인라인 <svg viewBox="0 0 24 24"><path d=… fill-rule="evenodd"></svg>의 path를 그대로 넣는다. */
export function Icon({ d, size: s = 22, color = colors.text, viewBox = '0 0 24 24', evenOdd = true }: {
  d: string | string[]; size?: number; color?: string; viewBox?: string; evenOdd?: boolean;
}) {
  const paths = Array.isArray(d) ? d : [d];
  return (
    <Svg width={s} height={s} viewBox={viewBox} fill="none">
      {paths.map((p, i) => <Path key={i} d={p} fill={color} fillRule={evenOdd ? 'evenodd' : 'nonzero'} />)}
    </Svg>
  );
}

/** 자주 쓰는 MingCute 경로 (시안에서 복사). */
export const ICON = {
  back: 'M8.293 12.707a1 1 0 0 1 0-1.414l5.657-5.657a1 1 0 1 1 1.414 1.414L10.414 12l4.95 4.95a1 1 0 0 1-1.414 1.414l-5.657-5.657Z',
  arrowRight: 'm14.707 5.636 5.657 5.657a1 1 0 0 1 0 1.414l-5.657 5.657a1 1 0 0 1-1.414-1.414l3.95-3.95H4a1 1 0 1 1 0-2h13.243l-3.95-3.95a1 1 0 1 1 1.414-1.414Z',
  check: 'M21.192 5.465a1 1 0 0 1 0 1.414L9.95 18.122a1.1 1.1 0 0 1-1.556 0l-5.586-5.586a1 1 0 1 1 1.415-1.415l4.95 4.95L19.777 5.465a1 1 0 0 1 1.414 0Z',
  // 2026-12-06: 글자(›·−·+)로 쓰던 아이콘을 MingCute로 바꾸며 추가
  next: 'M15.707 11.293a1 1 0 0 1 0 1.414l-5.657 5.657a1 1 0 1 1-1.414-1.414l4.95-4.95-4.95-4.95a1 1 0 0 1 1.414-1.414l5.657 5.657Z', // right_line
  minus: 'M15.943 8A1 1 0 0 0 14 8.333V14H8.333A1 1 0 0 0 8 15.943V19a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2zM10 16v3h9v-9h-3v4a2 2 0 0 1-2 2zM3 5a2 2 0 0 1 2-2h.75a1 1 0 0 1 0 2H5v.75a1 1 0 0 1-2 0zm4.75-1a1 1 0 0 1 1-1h1.5a1 1 0 1 1 0 2h-1.5a1 1 0 0 1-1-1m4.5 0a1 1 0 0 1 1-1H14a2 2 0 0 1 2 2v.667a1 1 0 1 1-2 0V5h-.75a1 1 0 0 1-1-1M4 7.75a1 1 0 0 1 1 1v1.5a1 1 0 1 1-2 0v-1.5a1 1 0 0 1 1-1m0 4.5a1 1 0 0 1 1 1V14h.667a1 1 0 1 1 0 2H5a2 2 0 0 1-2-2v-.75a1 1 0 0 1 1-1', // subtract_line
  plus: 'M11 20a1 1 0 1 0 2 0v-7h7a1 1 0 1 0 0-2h-7V4a1 1 0 1 0-2 0v7H4a1 1 0 1 0 0 2h7z', // add_line
  mail: 'M20 4a2 2 0 0 1 1.995 1.85L22 6v12a2 2 0 0 1-1.85 1.995L20 20H4a2 2 0 0 1-1.995-1.85L2 18V6a2 2 0 0 1 1.85-1.995L4 4zm0 3.414-6.94 6.94a1.5 1.5 0 0 1-2.12 0L4 7.414V18h16zM18.586 6H5.414L12 12.586z', // mail_line
  lock: 'M12 2a6 6 0 0 1 5.996 5.775L18 8h1a2 2 0 0 1 1.995 1.85L21 10v10a2 2 0 0 1-1.85 1.995L19 22H5a2 2 0 0 1-1.995-1.85L3 20V10a2 2 0 0 1 1.85-1.995L5 8h1a6 6 0 0 1 6-6m7 8H5v10h14zm-7 2a2 2 0 0 1 1.134 3.647l-.134.085V17a1 1 0 0 1-1.993.117L11 17v-1.268A2 2 0 0 1 12 12m0-8a4 4 0 0 0-4 4h8a4 4 0 0 0-4-4', // lock_line
  eyeOff: 'M3.05 9.31a1 1 0 1 1 1.914-.577c2.086 6.986 11.982 6.987 14.07.004a1 1 0 1 1 1.918.57 9.509 9.509 0 0 1-1.813 3.417L20.414 14A1 1 0 0 1 19 15.414l-1.311-1.311a9.116 9.116 0 0 1-2.32 1.269l.357 1.335a1 1 0 1 1-1.931.518l-.364-1.357c-.947.14-1.915.14-2.862 0l-.364 1.357a1 1 0 1 1-1.931-.518l.357-1.335a9.118 9.118 0 0 1-2.32-1.27l-1.31 1.312A1 1 0 0 1 3.585 14l1.275-1.275c-.784-.936-1.41-2.074-1.812-3.414Z',
} as const;

// ── 그라데이션 ─────────────────────────────────────────────────────────
/**
 * 시안 linear-gradient. 부모 크기를 꽉 채운다 (부모에 크기·position을 준다).
 * stops: [offset 0~1, color, opacity 0~1]. 기본 방향 위→아래 (to bottom).
 */
export function Gradient({ stops, direction = 'down', style }: {
  stops: [number, string, number?][]; direction?: 'down' | 'up' | 'right' | 'left'; style?: StyleProp<ViewStyle>;
}) {
  const id = `g${stops.map((s) => s.join('')).join('').replace(/[^a-z0-9]/gi, '')}${direction}`;
  const v = { down: [0, 0, 0, 1], up: [0, 1, 0, 0], right: [0, 0, 1, 0], left: [1, 0, 0, 0] }[direction];
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }, style]}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={id} x1={v[0]} y1={v[1]} x2={v[2]} y2={v[3]}>
            {stops.map(([o, c, op = 1], i) => <Stop key={i} offset={o} stopColor={c} stopOpacity={op} />)}
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

// ── 이미지 ────────────────────────────────────────────────────────────
export const IMG = {
  body_back: require('../../assets/publish/body_back.png'),
  body_front: require('../../assets/publish/body_front.png'),
  calves_back: require('../../assets/publish/calves_back.png'),
  g_cardio: require('../../assets/publish/g_cardio.png'),
  g_core: require('../../assets/publish/g_core.png'),
  g_lower: require('../../assets/publish/g_lower.png'),
  g_upper: require('../../assets/publish/g_upper.png'),
  legs_back_v2: require('../../assets/publish/legs_back_v2.png'),
  legs_front_v2: require('../../assets/publish/legs_front_v2.png'),
  legs_zoom: require('../../assets/publish/legs_zoom.png'),
  start_body_3d: require('../../assets/publish/start_body_3d.png'),
  // 캐릭터·보스 (2026-12-06 이시은이 준 그림을 나눠 저장). 바지 = boy, 치마 = girl (src/home/design.tsx AVATAR_IMG)
  char_boy_chibi: require('../../assets/publish/char_boy_chibi.png'), // 프로필·캐릭터 고르기
  char_girl_chibi: require('../../assets/publish/char_girl_chibi.png'),
  char_boy_sword: require('../../assets/publish/char_boy_sword.png'), // 내 정보 큰 그림
  char_girl_sword: require('../../assets/publish/char_girl_sword.png'),
  boy_kick: require('../../assets/publish/boy_kick.png'), // 리플레이·소개 공격 장면
  girl_kick: require('../../assets/publish/girl_kick.png'),
  boss_reaper: require('../../assets/publish/boss_reaper.png'), // 길드 주간 보스
} as const;

/** 시안 <img>. object-fit: contain → fit="contain", cover → "cover". */
export function Img({ src, style, fit = 'contain' }: { src: keyof typeof IMG; style?: StyleProp<ImageStyle>; fit?: 'contain' | 'cover' | 'stretch' }) {
  return <Image source={IMG[src]} style={style} resizeMode={fit} />;
}

// ── 스피너 (2026-12-06 마이크로 인터랙션) ─────────────────────────────────
/** 돌아가는 호(arc). 기본 ActivityIndicator 대신 라임 꼬리가 달린 원을 ease로 돌린다. */
export function Spinner({ size: s = 22, color = colors.accent, track = 'rgba(255, 255, 255, 0.14)' }: { size?: number; color?: string; track?: string }) {
  const spin = useRef(new RNAnimated.Value(0)).current;
  useEffect(() => {
    const loop = RNAnimated.loop(RNAnimated.timing(spin, { toValue: 1, duration: 800, easing: RNEasing.linear, useNativeDriver: Platform.OS !== 'web' }));
    loop.start();
    return () => loop.stop();
  }, [spin]);
  const stroke = Math.max(2, Math.round(s / 9));
  const r = (s - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <RNAnimated.View accessibilityRole="progressbar" accessibilityLabel="불러오는 중"
      style={{ width: s, height: s, transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
      <Svg width={s} height={s}>
        <Circle cx={s / 2} cy={s / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <Circle cx={s / 2} cy={s / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={`${c * 0.28} ${c}`} />
      </Svg>
    </RNAnimated.View>
  );
}

// ── 버튼 ──────────────────────────────────────────────────────────────
const btnBase: ViewStyle = {
  width: size.button.width, height: size.button.height, borderRadius: radius.pill,
  flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16,
};

/** 주요 버튼: 220×48 라임 pill, 글자 15 Bold 검정. arrow면 시작 화면처럼 오른쪽에 검은 원 + 화살표. */
export function PrimaryButton({ label, to, params, replace, onPress, arrow, style, disabled, loading }: {
  label: string; to?: ScreenName; params?: Params; replace?: boolean; onPress?: () => void; arrow?: boolean;
  style?: StyleProp<ViewStyle>; disabled?: boolean; loading?: boolean;
}) {
  return (
    <Tap
      to={to} params={params} replace={replace} onPress={onPress} label={label} disabled={disabled || loading} pressScale={0.96}
      // 비활성은 흐린 라임(올리브색)이 아니라 회색으로 보여 라임을 '누를 수 있음'에만 쓴다 (2026-12-02)
      style={[btnBase, { backgroundColor: disabled && !loading ? colors.surface2 : colors.accent }, arrow && { justifyContent: 'space-between', paddingLeft: 22, paddingRight: 6 }, style]}
    >
      {/* 버튼 로딩: 글자 대신 스피너 + '처리 중' (버튼 크기는 그대로) */}
      {loading
        ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Spinner size={18} color={colors.onAccent} track="rgba(0, 0, 0, 0.18)" /><Txt w={700} size={15} color={colors.onAccent}>처리 중</Txt></View>
        : <Txt w={700} size={15} color={disabled ? colors.textDisabled : colors.onAccent}>{label}</Txt>}
      {arrow && (
        <View style={{ width: 36, height: 36, borderRadius: radius.pill, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center' }}>
          <Icon d={ICON.arrowRight} size={18} color={colors.accent} />
        </View>
      )}
    </Tap>
  );
}

/** 보조 버튼: 220×48 pill, surface2 배경, 흰 글자. */
export function SecondaryButton({ label, to, params, replace, onPress, style, color = colors.text, bg = colors.surface2, disabled, loading }: {
  label: string; to?: ScreenName; params?: Params; replace?: boolean; onPress?: () => void; style?: StyleProp<ViewStyle>;
  color?: string; bg?: string; disabled?: boolean; loading?: boolean;
}) {
  return (
    <Tap to={to} params={params} replace={replace} onPress={onPress} label={label} disabled={disabled || loading} pressScale={0.96}
      style={[btnBase, { backgroundColor: bg }, (disabled || loading) && { opacity: 0.5 }, style]}>
      {loading ? <Spinner size={18} color={color} /> : <Txt w={700} size={15} color={color}>{label}</Txt>}
    </Tap>
  );
}

/**
 * 뒤로가기: 44×44, radius 14, 1.5px #2C2C2E 테두리. 시안 기본 위치 left 20, top 48.
 * to가 없으면 이전 화면으로, 이전 화면이 없으면(딥링크 등) fallback 화면(기본 홈)으로 간다.
 */
export function BackButton({ to, params, fallback = 'Home', style, border = colors.surface2 }: {
  to?: ScreenName; params?: Params; fallback?: ScreenName; style?: StyleProp<ViewStyle>; border?: string;
}) {
  const router = useRouter();
  const go = useGo();
  return (
    <Tap
      to={to}
      params={params}
      onPress={to ? undefined : () => (router.canGoBack() ? router.back() : go(fallback, undefined, { replace: true }))}
      label="뒤로"
      style={[{
        position: 'absolute', left: 20, top: 48, width: size.backButton, height: size.backButton,
        borderRadius: radius.backButton, borderWidth: 1.5, borderColor: border, alignItems: 'center', justifyContent: 'center',
      }, style]}
    >
      <Icon d={ICON.back} size={18} color={colors.text} />
    </Tap>
  );
}

/** 화면 아래 가운데 주요 버튼 자리 (시안: left 20, right 20, bottom 48). */
export function BottomArea({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ position: 'absolute', left: 20, right: 20, bottom: space.bottomButton, alignItems: 'center' }, style]}>{children}</View>;
}

/** 팝업 뒤 어둡게 (colors.scrim). */
export function Scrim({ color = colors.scrim }: { color?: string }) {
  return <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: color }} />;
}

// ── 불러오는 중 · 오류 · 빈 화면 (DESIGN.md 5절) ─────────────────────────
// 실패한 조회를 빈 목록으로 보여 주지 않는다. 오류에는 항상 다시 시도를 둔다.
const centerFill: ViewStyle = { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.screenX, gap: 12 };

export function Loading({ label = '불러오는 중' }: { label?: string }) {
  return (
    <View style={centerFill} accessibilityLiveRegion="polite">
      <Spinner size={28} />
      <Txt size={13} color={colors.textSecondary}>{label}</Txt>
    </View>
  );
}

// 실패 종류별 그림·제목·안내 (src/ui/status.ts). 'error'는 화면이 넘긴 message를 그대로 제목으로 쓴다.
const STATE_ICON = {
  offline: 'M4.222 3.222a1 1 0 0 1 1.32-.083l.094.083 2.395 2.395A12.99 12.99 0 0 1 12 5c3.59 0 6.84 1.456 9.192 3.808a1 1 0 0 1-1.414 1.414A10.962 10.962 0 0 0 12 7c-.642 0-1.27.055-1.882.16l-.455.089 1.769 1.769a8.975 8.975 0 0 1 6.932 2.618 1 1 0 0 1-1.414 1.414 6.991 6.991 0 0 0-3.057-1.791l-.296-.076 6.181 6.181a1 1 0 0 1-1.32 1.497l-.094-.083L4.222 4.636a1 1 0 0 1 0-1.414M12 17l.117.007a1 1 0 1 1-.234 0zm-1.247-3.843 1.918 1.918a2.987 2.987 0 0 0-2.792.803 1 1 0 0 1-1.415-1.414 5.002 5.002 0 0 1 2.028-1.232l.26-.075Zm-3.06-3.06 1.492 1.492A7.01 7.01 0 0 0 7.05 13.05a1 1 0 0 1-1.414-1.414 9.028 9.028 0 0 1 2.056-1.54Zm-2.91-2.91 1.446 1.446a11.06 11.06 0 0 0-2.007 1.589 1 1 0 0 1-1.414-1.414 13.059 13.059 0 0 1 1.974-1.622Z', // wifi_off_line
  update: 'M20 15a1 1 0 0 1 1 1v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4a1 1 0 1 1 2 0v4h14v-4a1 1 0 0 1 1-1M12 2a1 1 0 0 1 1 1v10.243l2.536-2.536a1 1 0 1 1 1.414 1.414l-4.066 4.066a1.25 1.25 0 0 1-1.768 0L7.05 12.121a1 1 0 1 1 1.414-1.414L11 13.243V3a1 1 0 0 1 1-1', // download_2_line
  forbidden: 'M12 2a6 6 0 0 1 5.996 5.775L18 8h1a2 2 0 0 1 1.995 1.85L21 10v10a2 2 0 0 1-1.85 1.995L19 22H5a2 2 0 0 1-1.995-1.85L3 20V10a2 2 0 0 1 1.85-1.995L5 8h1a6 6 0 0 1 6-6m7 8H5v10h14zm-7 2a2 2 0 0 1 1.134 3.647l-.134.085V17a1 1 0 0 1-1.993.117L11 17v-1.268A2 2 0 0 1 12 12m0-8a4 4 0 0 0-4 4h8a4 4 0 0 0-4-4', // lock_line
  error: 'm13.299 3.148 8.634 14.954a1.5 1.5 0 0 1-1.299 2.25H3.366a1.5 1.5 0 0 1-1.299-2.25l8.634-14.954c.577-1 2.02-1 2.598 0M12 4.898 4.232 18.352h15.536zM12 15a1 1 0 1 1 0 2 1 1 0 0 1 0-2m0-7a1 1 0 0 1 1 1v4a1 1 0 1 1-2 0V9a1 1 0 0 1 1-1', // alert_line
  success: 'M12 2c5.523 0 10 4.477 10 10s-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2m3.535 6.381-4.95 4.95-2.12-2.121a1 1 0 0 0-1.415 1.414l2.758 2.758a1.1 1.1 0 0 0 1.556 0l5.586-5.586a1 1 0 0 0-1.415-1.415', // check_circle_fill
} as const;
const STATE_COPY = {
  offline: { title: '인터넷 연결이 끊겼어요', desc: '와이파이나 데이터 연결을 확인한 뒤 다시 시도해 주세요.', tint: colors.warning, action: '다시 연결' },
  update: { title: '업데이트가 필요해요', desc: '새 버전에서만 이용할 수 있어요.\n팀에서 받은 최신 APK로 앱을 업데이트해 주세요.', tint: colors.accent, action: '다시 확인' },
  forbidden: { title: '볼 수 없는 화면이에요', desc: '이 정보를 볼 권한이 없어요.\n본인 기록이나 소속 길드만 볼 수 있어요.', tint: colors.danger, action: '돌아가기' },
  error: { title: '', desc: '잠시 뒤 다시 시도해 주세요.', tint: colors.danger, action: '다시 불러오기' },
} as const;

function StateIcon({ d, tint }: { d: string; tint: string }) {
  return (
    <PopIn kind="card" style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', marginBottom: 4 }}>
      <Icon d={d} size={34} color={tint} />
    </PopIn>
  );
}

/** 조회 실패 화면. kind로 인터넷 끊김·업데이트 필요·권한 없음·오류를 나눈다 (useLoad의 errorKind) */
export function ErrorState({ message, onRetry, retryLabel, kind = 'error' }: {
  message: string; onRetry?: () => void; retryLabel?: string; kind?: 'offline' | 'update' | 'forbidden' | 'error' | null;
}) {
  const router = useRouter();
  const k = kind ?? 'error';
  const copy = STATE_COPY[k];
  // 권한 없음은 다시 불러와도 같으므로 돌아가기를 준다
  const act = k === 'forbidden' ? () => (router.canGoBack() ? router.back() : router.replace(ROUTES.Home as never)) : onRetry;
  return (
    <View style={centerFill} accessibilityLiveRegion="polite">
      <StateIcon d={STATE_ICON[k]} tint={copy.tint} />
      <Txt w={700} size={17} align="center">{k === 'error' ? message : copy.title}</Txt>
      <Txt size={14} lh={1.5} color={colors.textSecondary} align="center">{copy.desc}</Txt>
      {act && <SecondaryButton label={k === 'error' ? (retryLabel ?? copy.action) : copy.action} onPress={act} style={{ marginTop: 8 }} />}
    </View>
  );
}

/** 성공 상태 (처리가 끝났음을 크게 보여 줄 때). 짧은 알림은 스낵바(snack)를 쓴다 */
export function SuccessState({ title, message, action }: { title: string; message?: string; action?: ReactNode }) {
  return (
    <View style={centerFill} accessibilityLiveRegion="polite">
      <StateIcon d={STATE_ICON.success} tint={colors.accent} />
      <Txt w={700} size={17} align="center">{title}</Txt>
      {message ? <Txt size={14} lh={1.5} color={colors.textSecondary} align="center">{message}</Txt> : null}
      {action}
    </View>
  );
}

/** 일부만 불러왔을 때 화면 위에 띄우는 띠 (나머지는 그대로 보여 준다) */
export function PartialNotice({ message = '일부 정보를 불러오지 못했어요', onRetry, style }: { message?: string; onRetry?: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <PopIn kind="card" accessibilityLiveRegion="polite"
      style={[{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 14, paddingRight: 6, height: 44, borderRadius: 14, backgroundColor: 'rgba(255, 159, 67, 0.12)', borderWidth: 1, borderColor: 'rgba(255, 159, 67, 0.35)' }, style]}>
      <Icon d={STATE_ICON.error} size={18} color={colors.warning} />
      <Txt w={600} size={13} color={colors.warning} style={{ flex: 1 }}>{message}</Txt>
      {onRetry && (
        <Tap label="다시 불러오기" onPress={onRetry} style={{ height: 36, paddingHorizontal: 10, justifyContent: 'center' }}>
          <Txt w={700} size={13} color={colors.text}>다시 시도</Txt>
        </Tap>
      )}
    </PopIn>
  );
}

export function EmptyState({ message, action }: { message: string; action?: ReactNode }) {
  return (
    <View style={centerFill}>
      <Txt size={14} color={colors.textSecondary} align="center">{message}</Txt>
      {action}
    </View>
  );
}

// ── 확인 팝업 (CONVERT.md 'Dialog': 가운데 카드 radius 24, 뒤 colors.scrim) ─────────
/**
 * 되돌리기 어려운 동작(로그아웃·길드 탈퇴 등) 전에 한 번 더 묻는다.
 * 버튼: 왼쪽 취소(surface2), 오른쪽 확인(라임). 확인 중이면 두 버튼 모두 잠근다.
 */
export function ConfirmDialog({ visible, title, message, confirmLabel, cancelLabel = '취소', onConfirm, onCancel, busy, error }: {
  visible: boolean; title: string; message?: string; confirmLabel: string; cancelLabel?: string;
  onConfirm: () => void; onCancel: () => void; busy?: boolean; error?: string | null;
}) {
  const btn: ViewStyle = { flex: 1, height: size.button.height, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={busy ? undefined : onCancel} statusBarTranslucent>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 }}>
        <Pressable accessibilityLabel="닫기" onPress={busy ? undefined : onCancel} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: colors.scrim }} />
        <PopIn accessibilityViewIsModal style={{ width: '100%', maxWidth: 326, borderRadius: radius.dialog, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, padding: 24, gap: 8 }}>
          <Txt accessibilityRole="header" w={700} size={20} align="center">{title}</Txt>
          {message ? <Txt size={14} color={colors.textSecondary} align="center" lh={1.5}>{message}</Txt> : null}
          {error ? <Txt size={13} color={colors.danger} align="center" accessibilityLiveRegion="polite">{error}</Txt> : null}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
            <Tap label={cancelLabel} onPress={onCancel} disabled={busy} style={[btn, { backgroundColor: colors.surface2 }]}>
              <Txt w={700} size={15}>{cancelLabel}</Txt>
            </Tap>
            <Tap label={confirmLabel} onPress={onConfirm} disabled={busy} style={[btn, { backgroundColor: colors.accent }]}>
              {busy ? <Spinner size={18} color={colors.onAccent} track="rgba(0, 0, 0, 0.18)" /> : <Txt w={700} size={15} color={colors.onAccent}>{confirmLabel}</Txt>}
            </Tap>
          </View>
        </PopIn>
      </View>
    </Modal>
  );
}

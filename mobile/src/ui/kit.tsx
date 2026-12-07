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
// 2026-12-07 이시은 요청: 선(_line) 아이콘을 안까지 채운(_fill) 아이콘으로 바꿈 (MingCute 2.9.72 공식 경로, Apache-2.0).
// 상태를 나타내는 곳(하단 탭 안 고름, 길드 저장 안 함, 출석 안 한 날)은 선 아이콘을 그대로 둔다.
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
  back: 'M7.94 13.06a1.5 1.5 0 0 1 0-2.12l5.656-5.658a1.5 1.5 0 1 1 2.121 2.122L11.122 12l4.596 4.596a1.5 1.5 0 1 1-2.12 2.122L7.938 13.06Z',
  arrowRight: 'm15.06 5.283 5.657 5.657a1.5 1.5 0 0 1 0 2.12l-5.656 5.658a1.5 1.5 0 0 1-2.122-2.122l3.096-3.096H4.5a1.5 1.5 0 0 1 0-3h11.535L12.94 7.404a1.5 1.5 0 0 1 2.122-2.121Z',
  check: 'M21.546 5.111a1.5 1.5 0 0 1 0 2.121L10.303 18.475a1.6 1.6 0 0 1-2.263 0L2.454 12.89a1.5 1.5 0 1 1 2.121-2.121l4.596 4.596L19.424 5.111a1.5 1.5 0 0 1 2.122 0',
  // 2026-12-06: 글자(›·−·+)로 쓰던 아이콘을 MingCute로 바꾸며 추가
  next: 'M16.06 10.94a1.5 1.5 0 0 1 0 2.12l-5.656 5.658a1.5 1.5 0 1 1-2.121-2.122L12.879 12 8.283 7.404a1.5 1.5 0 0 1 2.12-2.122l5.658 5.657Z', // right_line
  minus: 'M5 3a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3v3a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2h-3V5a2 2 0 0 0-2-2zm0 2h9v9H5z', // subtract_line
  plus: 'M10.5 20a1.5 1.5 0 0 0 3 0v-6.5H20a1.5 1.5 0 0 0 0-3h-6.5V4a1.5 1.5 0 0 0-3 0v6.5H4a1.5 1.5 0 0 0 0 3h6.5z', // add_line
  mail: 'm2.068 5.482 8.875 8.876a1.5 1.5 0 0 0 2.008.103l.114-.103 8.869-8.87c.029.11.048.222.058.337L22 6v12a2 2 0 0 1-1.85 1.995L20 20H4a2 2 0 0 1-1.995-1.85L2 18V6c0-.12.01-.236.03-.35zM20 4c.121 0 .24.01.355.031l.17.039-8.52 8.52-8.523-8.522c.11-.03.224-.05.34-.06L4 4z', // mail_line
  lock: 'M6 8a6 6 0 1 1 12 0h1a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2zm6-4a4 4 0 0 1 4 4H8a4 4 0 0 1 4-4m2 10a2 2 0 0 1-1 1.732V17a1 1 0 1 1-2 0v-1.268A2 2 0 0 1 12 12a2 2 0 0 1 2 2', // lock_line
  eyeOff: 'M2.5 9a1.5 1.5 0 0 1 2.945-.404c1.947 6.502 11.158 6.503 13.109.005a1.5 1.5 0 1 1 2.877.85 10.104 10.104 0 0 1-1.623 3.236l.96.96a1.5 1.5 0 1 1-2.122 2.12l-1.01-1.01a9.616 9.616 0 0 1-1.67.915l.243.906a1.5 1.5 0 0 1-2.897.776l-.251-.935c-.705.073-1.417.073-2.122 0l-.25.935a1.5 1.5 0 0 1-2.898-.776l.242-.907a9.61 9.61 0 0 1-1.669-.914l-1.01 1.01a1.5 1.5 0 1 1-2.122-2.12l.96-.96a10.102 10.102 0 0 1-1.62-3.23A1.5 1.5 0 0 1 2.5 9',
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
  width: size.button.width, height: size.button.height, borderRadius: radius.button,
  flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16,
};

/** 주요 버튼: 폭을 꽉 채운 56 라임 알약, 글자 17 Bold 검정 (2026-12-07 통일, 옛 220×48·15). arrow면 시작 화면처럼 오른쪽에 검은 원 + 화살표. */
export function PrimaryButton({ label, to, params, replace, onPress, arrow, style, disabled, loading }: {
  label: string; to?: ScreenName; params?: Params; replace?: boolean; onPress?: () => void; arrow?: boolean;
  style?: StyleProp<ViewStyle>; disabled?: boolean; loading?: boolean;
}) {
  return (
    <Tap
      to={to} params={params} replace={replace} onPress={onPress} label={label} disabled={disabled || loading} pressScale={0.96}
      // 비활성은 흐린 라임(올리브색)이 아니라 회색으로 보여 라임을 '누를 수 있음'에만 쓴다 (2026-12-02)
      style={[btnBase, { backgroundColor: disabled && !loading ? colors.surface2 : colors.accent }, arrow && { justifyContent: 'space-between', paddingLeft: 24, paddingRight: 8 }, style]}
    >
      {/* 버튼 로딩: 글자 대신 스피너 + '처리 중' (버튼 크기는 그대로) */}
      {loading
        ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Spinner size={18} color={colors.onAccent} track="rgba(0, 0, 0, 0.18)" /><Txt w={700} size={17} color={colors.onAccent}>처리 중</Txt></View>
        : <Txt w={700} size={17} color={disabled ? colors.textDisabled : colors.onAccent}>{label}</Txt>}
      {arrow && (
        <View style={{ width: 40, height: 40, borderRadius: radius.pill, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center' }}>
          <Icon d={ICON.arrowRight} size={18} color={colors.accent} />
        </View>
      )}
    </Tap>
  );
}

/** 보조 버튼: 주요 버튼과 같은 크기, surface2 배경, 흰 글자. */
export function SecondaryButton({ label, to, params, replace, onPress, style, color = colors.text, bg = colors.surface2, disabled, loading }: {
  label: string; to?: ScreenName; params?: Params; replace?: boolean; onPress?: () => void; style?: StyleProp<ViewStyle>;
  color?: string; bg?: string; disabled?: boolean; loading?: boolean;
}) {
  return (
    <Tap to={to} params={params} replace={replace} onPress={onPress} label={label} disabled={disabled || loading} pressScale={0.96}
      style={[btnBase, { backgroundColor: bg }, (disabled || loading) && { opacity: 0.5 }, style]}>
      {loading ? <Spinner size={18} color={color} /> : <Txt w={700} size={17} color={color}>{label}</Txt>}
    </Tap>
  );
}

/** 카드 안 작은 알약 버튼 (참고: 출석체크 앱의 '지금 받기'). tone: 'accent'(라임 채움) | 'soft'(연한 라임 바탕 + 라임 글자) */
export function PillButton({ label, to, params, onPress, tone = 'accent', disabled, style }: {
  label: string; to?: ScreenName; params?: Params; onPress?: () => void; tone?: 'accent' | 'soft'; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const on = tone === 'accent';
  return (
    <Tap to={to} params={params} onPress={onPress} label={label} disabled={disabled} pressScale={0.94}
      style={[{ minWidth: 88, height: size.pillButton.height, paddingHorizontal: 18, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center',
        backgroundColor: disabled ? colors.surface2 : on ? colors.accent : colors.accentSoft }, style]}>
      <Txt w={700} size={15} color={disabled ? colors.textDisabled : on ? colors.onAccent : colors.accent}>{label}</Txt>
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
  offline: 'M3.868 2.868a1.5 1.5 0 0 1 2.008-.103l.114.103 2.182 2.183A13.5 13.5 0 0 1 12 4.5c3.727 0 7.105 1.513 9.546 3.954a1.5 1.5 0 1 1-2.122 2.121 10.462 10.462 0 0 0-8.295-3.04l-.428.044.928.928a9.475 9.475 0 0 1 7.089 2.775 1.5 1.5 0 1 1-2.122 2.122 6.553 6.553 0 0 0-.398-.367l-.21-.17 4.144 4.143a1.5 1.5 0 0 1-2.008 2.225l-.114-.103L3.868 4.99a1.5 1.5 0 0 1 0-2.122M12 16.5l.144.007a1.5 1.5 0 1 1-.288 0zm-1.966-3.638 2.769 2.77A2.499 2.499 0 0 0 12 15.5c-.622 0-1.189.225-1.627.601l-.14.131a1.5 1.5 0 0 1-2.122-2.121 5.512 5.512 0 0 1 1.653-1.137zM7.057 9.886l2.213 2.213a6.514 6.514 0 0 0-1.866 1.305 1.5 1.5 0 1 1-2.122-2.121 9.533 9.533 0 0 1 1.775-1.397M4.172 7l2.16 2.16c-.636.408-1.225.883-1.757 1.415a1.5 1.5 0 1 1-2.121-2.12A13.338 13.338 0 0 1 4.172 7', // wifi_off_line
  update: 'M20 14.5a1.5 1.5 0 0 1 1.5 1.5v4a2.5 2.5 0 0 1-2.5 2.5H5A2.5 2.5 0 0 1 2.5 20v-4a1.5 1.5 0 0 1 3 0v3.5h13V16a1.5 1.5 0 0 1 1.5-1.5m-8-13A1.5 1.5 0 0 1 13.5 3v9.036l1.682-1.682a1.5 1.5 0 0 1 2.121 2.12l-4.066 4.067a1.75 1.75 0 0 1-2.474 0l-4.066-4.066a1.5 1.5 0 0 1 2.121-2.121l1.682 1.682V3A1.5 1.5 0 0 1 12 1.5', // download_2_line
  forbidden: 'M6 8a6 6 0 1 1 12 0h1a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2zm6-4a4 4 0 0 1 4 4H8a4 4 0 0 1 4-4m2 10a2 2 0 0 1-1 1.732V17a1 1 0 1 1-2 0v-1.268A2 2 0 0 1 12 12a2 2 0 0 1 2 2', // lock_line
  error: 'm13.299 3.148 8.634 14.954a1.5 1.5 0 0 1-1.299 2.25H3.366a1.5 1.5 0 0 1-1.299-2.25l8.634-14.954c.577-1 2.02-1 2.598 0M12 15a1 1 0 1 0 0 2 1 1 0 0 0 0-2m0-7a1 1 0 0 0-.993.883L11 9v4a1 1 0 0 0 1.993.117L13 13V9a1 1 0 0 0-1-1', // alert_line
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

// ── 팝업 (2026-12-07 이시은 요청으로 통일, 참고: 게임 라운지 '티켓 획득' 팝업) ─────────────
// 위에 그림(있으면 카드 위로 반쯤 걸침) → 작은 설명 → 라임 큰 제목 → 정보 알약 → 아래 버튼 2개(연한 라임 '닫기' + 라임 확인).
// 판은 불투명(colors.popup), 모서리 28. 모든 가운데 팝업은 PopupCard를 쓴다.

/** 팝업 카드 본문 (Modal 없이). 화면에서 직접 띄우는 팝업(출석 팝업 등)도 이걸 쓴다 */
/** 웹에서 낱말 단위로만 줄바꿈 (네이티브는 무시됨) */
const KEEP_WORDS = { wordBreak: 'keep-all' } as never;

export function PopupCard({ art, eyebrow, title, message, info, error, children, cancelLabel, onCancel, confirmLabel, onConfirm, busy, confirmDisabled, style }: {
  /** 카드 위쪽 그림. 카드 위로 반쯤 걸친다 */
  art?: ReactNode;
  /** 제목 위 작은 글 (예: '웰컴 티켓 받기') */
  eyebrow?: string;
  title: string; message?: string;
  /** 정보 알약 (예: '내 라운지 티켓 1') */
  info?: ReactNode;
  error?: string | null;
  children?: ReactNode;
  cancelLabel?: string; onCancel?: () => void;
  confirmLabel?: string; onConfirm?: () => void;
  busy?: boolean; confirmDisabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const btn: ViewStyle = { flex: 1, height: size.button.height, borderRadius: radius.button, alignItems: 'center', justifyContent: 'center' };
  return (
    <PopIn accessibilityViewIsModal style={[{ width: '100%', maxWidth: 340, marginTop: art ? 70 : 0, borderRadius: radius.dialog, backgroundColor: colors.popup, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 22, paddingBottom: 22, paddingTop: art ? 0 : 28, alignItems: 'center' }, style]}>
      {art ? <View style={{ marginTop: -70, height: 150, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'flex-end' }}>{art}</View> : null}
      {eyebrow ? <Txt w={600} size={15} align="center" style={{ marginTop: art ? 10 : 0 }}>{eyebrow}</Txt> : null}
      <Txt accessibilityRole="header" face="display" size={24} lh={1.3} color={eyebrow ? colors.accent : colors.text} align="center" style={{ marginTop: eyebrow ? 4 : art ? 12 : 0 }}>{title}</Txt>
      {/* 웹에서 한국어가 낱말 중간에서 끊기지 않게 keep-all (2026-12-07 이시은 요청) */}
      {message ? <Txt size={14} color={colors.textSecondary} align="center" lh={1.5} style={[{ marginTop: 8 }, KEEP_WORDS]}>{message}</Txt> : null}
      {info ? (
        <View style={{ marginTop: 16, minHeight: 48, paddingHorizontal: 22, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          {typeof info === 'string' ? <Txt w={700} size={16}>{info}</Txt> : info}
        </View>
      ) : null}
      {children}
      {error ? <Txt size={13} color={colors.danger} align="center" accessibilityLiveRegion="polite" style={[{ marginTop: 12 }, KEEP_WORDS]}>{error}</Txt> : null}
      {(onCancel || onConfirm) && (
        <View style={{ alignSelf: 'stretch', flexDirection: 'row', gap: 10, marginTop: 24 }}>
          {onCancel && cancelLabel ? (
            <Tap label={cancelLabel} onPress={onCancel} disabled={busy} pressScale={0.96} style={[btn, { backgroundColor: colors.accentSoft }]}>
              <Txt w={700} size={16} color={colors.accent}>{cancelLabel}</Txt>
            </Tap>
          ) : null}
          {onConfirm && confirmLabel ? (
            <Tap label={confirmLabel} onPress={onConfirm} disabled={busy || confirmDisabled} pressScale={0.96} style={[btn, { backgroundColor: confirmDisabled ? colors.surface2 : colors.accent }]}>
              {busy ? <Spinner size={18} color={colors.onAccent} track="rgba(0, 0, 0, 0.18)" /> : <Txt w={700} size={16} color={confirmDisabled ? colors.textDisabled : colors.onAccent}>{confirmLabel}</Txt>}
            </Tap>
          ) : null}
        </View>
      )}
    </PopIn>
  );
}

/** 화면 위에 띄우는 팝업 자리 (어둡게 + 가운데). Modal을 쓰지 않는 화면용 */
export function PopupLayer({ children, onDismiss }: { children: ReactNode; onDismiss?: () => void }) {
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 }}>
      <Pressable accessibilityLabel="닫기" onPress={onDismiss} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: colors.scrim }} />
      {children}
    </View>
  );
}

/**
 * 되돌리기 어려운 동작(로그아웃·길드 탈퇴 등) 전에 한 번 더 묻는다. 모양은 PopupCard.
 * 확인 중이면 두 버튼 모두 잠근다.
 */
export function ConfirmDialog({ visible, title, message, confirmLabel, cancelLabel = '취소', onConfirm, onCancel, busy, error, art, eyebrow, info }: {
  visible: boolean; title: string; message?: string; confirmLabel: string; cancelLabel?: string;
  onConfirm: () => void; onCancel: () => void; busy?: boolean; error?: string | null;
  art?: ReactNode; eyebrow?: string; info?: ReactNode;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={busy ? undefined : onCancel} statusBarTranslucent>
      <PopupLayer onDismiss={busy ? undefined : onCancel}>
        <PopupCard art={art} eyebrow={eyebrow} title={title} message={message} info={info} error={error}
          cancelLabel={cancelLabel} onCancel={onCancel} confirmLabel={confirmLabel} onConfirm={onConfirm} busy={busy} />
      </PopupLayer>
    </Modal>
  );
}

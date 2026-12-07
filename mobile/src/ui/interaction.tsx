// 마이크로 인터랙션 부품 (2026-12-06 이시은 요청): 스위치 · 체크박스 · 페이지 인디케이터 · 스낵바 · 컨페티.
// 스피너와 버튼 로딩·눌림은 kit.tsx(Spinner, Tap pressScale)에 있다.
// 움직임은 RN Animated로 만들어 웹 미리보기에서도 같게 움직인다. 새 라이브러리는 쓰지 않는다.
import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Icon, Tap, Txt, colors, radius } from './kit';
import { hideSnack, snack, subscribeSnack, type SnackItem } from './snack';

const native = Platform.OS !== 'web';
const OUT = Easing.out(Easing.cubic);


/** 값이 바뀔 때 0↔1로 움직이는 값 */
function useToggleAnim(on: boolean, spring = true) {
  const v = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    const anim = spring
      ? Animated.spring(v, { toValue: on ? 1 : 0, useNativeDriver: false, speed: 18, bounciness: 7 })
      : Animated.timing(v, { toValue: on ? 1 : 0, duration: 180, easing: OUT, useNativeDriver: false });
    anim.start();
  }, [on, spring, v]);
  return v;
}

// ── 스위치 ───────────────────────────────────────────────────────────
/** 켜고 끄는 스위치 (51×31). onChange가 없으면 그림만 그린다 (줄 전체를 누르는 설정 행 안에서 쓰기). */
export function Switch({ on, onChange, label, disabled }: { on: boolean; onChange?: (next: boolean) => void; label?: string; disabled?: boolean }) {
  const v = useToggleAnim(on);
  const track = (
    <Animated.View style={{
      width: 51, height: 31, borderRadius: 999, padding: 2, opacity: disabled ? 0.4 : 1,
      backgroundColor: v.interpolate({ inputRange: [0, 1], outputRange: ['#39393D', colors.accent] }),
    }}>
      <Animated.View style={{
        width: 27, height: 27, borderRadius: 999, backgroundColor: '#FFFFFF',
        shadowColor: '#000000', shadowOpacity: 0.25, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 2,
        transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, 20] }) }],
      }} />
    </Animated.View>
  );
  if (!onChange) return <View accessibilityRole="switch" accessibilityState={{ checked: on, disabled }}>{track}</View>;
  return (
    <Tap label={label} disabled={disabled} onPress={() => onChange(!on)} style={{ padding: 4 }}>
      <View accessibilityRole="switch" accessibilityState={{ checked: on, disabled }}>{track}</View>
    </Tap>
  );
}

// ── 체크박스 ──────────────────────────────────────────────────────────
/** 둥근 사각 체크박스. 체크하면 라임으로 차며 체크 표시가 통통 튀어 나온다. 그림만 그리므로 누르는 곳은 부르는 쪽이 정한다 */
export function Checkbox({ checked, size: s = 22, style }: { checked: boolean; size?: number; style?: StyleProp<ViewStyle> }) {
  const v = useToggleAnim(checked);
  return (
    <Animated.View style={[{
      width: s, height: s, borderRadius: Math.round(s * 0.3), borderWidth: 1.5, alignItems: 'center', justifyContent: 'center',
      borderColor: v.interpolate({ inputRange: [0, 1], outputRange: [colors.borderStrong, colors.accent] }),
      backgroundColor: v.interpolate({ inputRange: [0, 1], outputRange: ['rgba(185, 253, 80, 0)', colors.accent] }),
    }, style]}>
      <Animated.View style={{ opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }] }}>
        {/* 체크 표시는 선으로 그린다. 2026-12-07 이시은 요청: 조금 더 굵게 (전에는 MingCute check_line, 굵기 약 2) */}
        <Svg width={s * 0.68} height={s * 0.68} viewBox="0 0 24 24" fill="none">
          <Path d="M4.5 12.5l5 5L19.5 7" stroke={colors.onAccent} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

// ── 페이지 인디케이터 ─────────────────────────────────────────────────
/** 점 인디케이터. 지금 장은 라임 알약(22px)으로 늘어난다. from을 주면 그 장에서 지금 장으로 미끄러지듯 바뀐다 */
export function PageDots({ count, page, from, style }: { count: number; page: number; from?: number; style?: StyleProp<ViewStyle> }) {
  const p = useRef(new Animated.Value(from ?? page)).current;
  useEffect(() => {
    Animated.timing(p, { toValue: page, duration: 360, easing: OUT, useNativeDriver: false }).start();
  }, [page, p]);
  return (
    <View accessible accessibilityLabel={`${count}장 중 ${page + 1}번째`} style={[{ flexDirection: 'row', alignItems: 'center', gap: 6 }, style]}>
      {Array.from({ length: count }, (_, i) => {
        const near = { inputRange: [i - 1, i, i + 1], outputRange: [0, 1, 0], extrapolate: 'clamp' as const };
        const t = p.interpolate(near);
        return (
          <Animated.View key={i} style={{
            height: 8, borderRadius: 999,
            width: t.interpolate({ inputRange: [0, 1], outputRange: [8, 22] }),
            backgroundColor: t.interpolate({ inputRange: [0, 1], outputRange: [colors.borderStrong, colors.accent] }),
          }} />
        );
      })}
    </View>
  );
}

// ── 스낵바 ───────────────────────────────────────────────────────────
const SNACK_ICON: Record<SnackItem['kind'], { d: string; color: string }> = {
  success: { d: 'M12 2c5.523 0 10 4.477 10 10s-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2m3.535 6.381-4.95 4.95-2.12-2.121a1 1 0 0 0-1.415 1.414l2.758 2.758a1.1 1.1 0 0 0 1.556 0l5.586-5.586a1 1 0 0 0-1.415-1.415', color: colors.accent },
  error: { d: 'm13.299 3.148 8.634 14.954a1.5 1.5 0 0 1-1.299 2.25H3.366a1.5 1.5 0 0 1-1.299-2.25l8.634-14.954c.577-1 2.02-1 2.598 0M12 15a1 1 0 1 0 0 2 1 1 0 0 0 0-2m0-7a1 1 0 0 0-.993.883L11 9v4a1 1 0 0 0 1.993.117L13 13V9a1 1 0 0 0-1-1', color: colors.danger },
  info: { d: 'M12 2c5.523 0 10 4.477 10 10s-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2m0 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16m0 6a1 1 0 0 1 1 1v5a1 1 0 1 1-2 0v-5a1 1 0 0 1 1-1m0-3a1.25 1.25 0 1 1 0 2.5A1.25 1.25 0 0 1 12 7', color: colors.text },
  offline: { d: 'M3.868 2.868a1.5 1.5 0 0 1 2.008-.103l.114.103 2.182 2.183A13.5 13.5 0 0 1 12 4.5c3.727 0 7.105 1.513 9.546 3.954a1.5 1.5 0 1 1-2.122 2.121 10.462 10.462 0 0 0-8.295-3.04l-.428.044.928.928a9.475 9.475 0 0 1 7.089 2.775 1.5 1.5 0 1 1-2.122 2.122 6.553 6.553 0 0 0-.398-.367l-.21-.17 4.144 4.143a1.5 1.5 0 0 1-2.008 2.225l-.114-.103L3.868 4.99a1.5 1.5 0 0 1 0-2.122M12 16.5l.144.007a1.5 1.5 0 1 1-.288 0zm-1.966-3.638 2.769 2.77A2.499 2.499 0 0 0 12 15.5c-.622 0-1.189.225-1.627.601l-.14.131a1.5 1.5 0 0 1-2.122-2.121 5.512 5.512 0 0 1 1.653-1.137zM7.057 9.886l2.213 2.213a6.514 6.514 0 0 0-1.866 1.305 1.5 1.5 0 1 1-2.122-2.121 9.533 9.533 0 0 1 1.775-1.397M4.172 7l2.16 2.16c-.636.408-1.225.883-1.757 1.415a1.5 1.5 0 1 1-2.121-2.12A13.338 13.338 0 0 1 4.172 7', color: colors.warning },
};
const SNACK_MS = 2600;

/** 앱 루트에 한 번 둔다. snack()으로 보낸 알림을 아래에서 밀어 올려 보여 주고, 잠시 뒤 내려 보낸다.
 *  웹 미리보기에서는 브라우저의 온라인·오프라인 변화도 알려 준다 */
export function SnackHost() {
  const insets = useSafeAreaInsets();
  const [item, setItem] = useState<SnackItem | null>(null);
  const y = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => subscribeSnack((next) => {
    if (timer.current) clearTimeout(timer.current);
    if (!next) {
      Animated.timing(y, { toValue: 0, duration: 200, easing: OUT, useNativeDriver: native }).start(() => setItem(null));
      return;
    }
    setItem(next);
    y.setValue(0);
    Animated.spring(y, { toValue: 1, useNativeDriver: native, speed: 16, bounciness: 6 }).start();
    AccessibilityInfo.announceForAccessibility?.(next.message);
    if (!next.sticky) timer.current = setTimeout(hideSnack, SNACK_MS);
  }), [y]);

  // 웹: 연결이 끊기거나 돌아오면 알린다 (폰은 연결 감지 라이브러리가 없어 요청이 실패할 때 화면에서 알린다)
  useEffect(() => {
    const w = globalThis as { addEventListener?: (t: string, f: () => void) => void; removeEventListener?: (t: string, f: () => void) => void };
    if (Platform.OS !== 'web' || !w.addEventListener) return;
    const off = () => snack('인터넷 연결이 끊겼어요', 'offline', { sticky: true });
    const on = () => snack('다시 연결됐어요', 'success');
    w.addEventListener('offline', off); w.addEventListener('online', on);
    return () => { w.removeEventListener?.('offline', off); w.removeEventListener?.('online', on); };
  }, []);

  if (!item) return null;
  const icon = SNACK_ICON[item.kind];

  // 성공·오류는 화면 가운데 팝업으로 (2026-12-07 이시은 요청). 잠시 뒤 저절로 닫히고, 아무 데나 눌러도 닫힌다.
  // 안내(info)·연결 끊김(offline)은 지금처럼 아래 스낵바.
  if (item.kind === 'success' || item.kind === 'error') {
    const ok = item.kind === 'success';
    return (
      <Animated.View accessibilityLiveRegion="polite" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, opacity: y, zIndex: 200 }}>
        {/* 뒤 배경(누르면 닫힘)과 카드를 형제로 둔다 — 버튼 안에 버튼을 넣으면 웹에서 오류가 나서 */}
        <Tap label="알림 닫기" onPress={hideSnack} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.55)' }} />
        <View pointerEvents="box-none" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 }}>
          <Animated.View style={{
            width: '100%', maxWidth: 320, borderRadius: radius.dialog, backgroundColor: colors.popup, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.1)',
            paddingTop: 28, paddingBottom: item.action ? 16 : 28, paddingHorizontal: 24, alignItems: 'center', gap: 14,
            transform: [{ scale: y.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }],
          }}>
            <View style={{ width: 64, height: 64, borderRadius: 999, backgroundColor: ok ? colors.accentSoft : 'rgba(255, 128, 128, 0.16)', alignItems: 'center', justifyContent: 'center' }}>
              <Icon d={icon.d} size={32} color={icon.color} />
            </View>
            <Txt w={700} size={17} align="center" lh={1.45} style={{ wordBreak: 'keep-all' } as never}>{item.message}</Txt>
            {item.action && (
              <Tap label={item.action.label} onPress={() => { item.action?.onPress(); hideSnack(); }}
                style={{ alignSelf: 'stretch', height: 52, borderRadius: radius.button, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' }}>
                <Txt w={700} size={16} color={colors.accent}>{item.action.label}</Txt>
              </Tap>
            )}
          </Animated.View>
        </View>
      </Animated.View>
    );
  }

  return (
    <Animated.View pointerEvents="box-none" accessibilityLiveRegion="polite" style={{
      position: 'absolute', left: 16, right: 16, bottom: Math.max(insets.bottom, 12) + 92,
      opacity: y, transform: [{ translateY: y.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }],
    }}>
      <View style={{
        minHeight: 52, borderRadius: 16, paddingLeft: 16, paddingRight: item.action || item.sticky ? 6 : 16, paddingVertical: 8,
        flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#2C2C2E', borderWidth: 0.5, borderColor: 'rgba(255, 255, 255, 0.12)',
        shadowColor: '#000000', shadowOpacity: 0.5, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 14,
      }}>
        <Icon d={icon.d} size={20} color={icon.color} />
        <Txt w={600} size={14} style={{ flex: 1 }}>{item.message}</Txt>
        {item.action && (
          <Tap label={item.action.label} onPress={() => { item.action?.onPress(); hideSnack(); }} style={{ height: 40, paddingHorizontal: 12, justifyContent: 'center' }}>
            <Txt w={700} size={14} color={colors.accent}>{item.action.label}</Txt>
          </Tap>
        )}
        {item.sticky && !item.action && (
          <Tap label="닫기" onPress={hideSnack} style={{ height: 40, paddingHorizontal: 12, justifyContent: 'center' }}>
            <Txt w={700} size={14} color={colors.textSecondary}>닫기</Txt>
          </Tap>
        )}
      </View>
    </Animated.View>
  );
}

// ── 컨페티 ───────────────────────────────────────────────────────────
const CONFETTI_COLORS = [colors.accent, '#FFFFFF', '#FFD166', '#7CF5C8', colors.accent];

/** 화면 위에서 색종이가 흩날리며 떨어진다 (처음 가입 축하). 누르기를 막지 않고, 동작 줄이기 설정이면 띄우지 않는다 */
/** scale: 조각 크기 배수, spread: 조각이 늦게 출발하는 최대 비율(0~1). 웰컴 화면은 크고 느리게 쓴다 */
export function Confetti({ count = 46, duration = 2600, scale = 1, spread = 0.25 }: { count?: number; duration?: number; scale?: number; spread?: number }) {
  const { width, height } = useWindowDimensions();
  const [reduce, setReduce] = useState(false);
  const [done, setDone] = useState(false);
  const t = useRef(new Animated.Value(0)).current;
  const pieces = useMemo(() => Array.from({ length: count }, (_, i) => ({
    x: Math.random() * width,
    drift: (Math.random() - 0.5) * 140,
    delay: Math.random() * spread,
    w: (6 + Math.random() * 6) * scale,
    h: (10 + Math.random() * 8) * scale,
    spin: (Math.random() < 0.5 ? -1 : 1) * (360 + Math.random() * 540),
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    round: i % 4 === 0,
  })), [count, width, scale, spread]);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled?.().then((r) => setReduce(!!r)).catch(() => undefined);
    Animated.timing(t, { toValue: 1, duration, easing: scale > 1 ? Easing.linear : Easing.out(Easing.quad), useNativeDriver: native }).start(() => setDone(true));
  }, [duration, t]);

  if (reduce || done) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'hidden' }}>
      {pieces.map((p, i) => {
        const range = { inputRange: [0, p.delay, 1], extrapolate: 'clamp' as const };
        return (
          <Animated.View key={i} style={{
            position: 'absolute', left: p.x, top: -30, width: p.w, height: p.round ? p.w : p.h,
            borderRadius: p.round ? 999 : 2, backgroundColor: p.color,
            opacity: t.interpolate({ inputRange: [0, 0.75, 1], outputRange: [1, 1, 0] }),
            transform: [
              { translateY: t.interpolate({ ...range, outputRange: [0, 0, height + 60] }) },
              { translateX: t.interpolate({ ...range, outputRange: [0, 0, p.drift] }) },
              { rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.spin}deg`] }) },
            ],
          }} />
        );
      })}
    </View>
  );
}

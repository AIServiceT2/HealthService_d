// 앱을 켤 때 시작 화면 전에 잠깐 보이는 로고 화면 (2026-12-07 이시은 요청, 로고: assets/publish/logo.png).
// 글꼴을 불러오는 동안 + 최소 2초 보여 주고, 사라질 때 0.3초 동안 옅어진다. 동작 줄이기 설정이면 움직이지 않는다.
// 바탕은 검정(#000000). 새 로고 그림은 바탕이 투명하고 둘레 여백이 커서 크게(320) 그린다 (2026-12-07 이시은 요청).
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, StyleSheet } from 'react-native';

export const SPLASH_BG = '#000000';
const MIN_MS = 2000; // 2026-12-07 이시은 요청: 조금 더 오래 (전에는 1.2초)
const LOGO = require('../../assets/publish/logo.png');

export function Splash({ ready }: { ready: boolean }) {
  const [gone, setGone] = useState(false);
  const [minDone, setMinDone] = useState(false);
  const fade = useRef(new Animated.Value(1)).current;
  const pop = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const t = setTimeout(() => setMinDone(true), MIN_MS);
    Animated.timing(pop, { toValue: 1, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    return () => clearTimeout(t);
  }, [pop]);

  useEffect(() => {
    if (!ready || !minDone) return;
    let alive = true;
    void AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((reduce) => {
      if (!alive) return;
      if (reduce) { setGone(true); return; }
      Animated.timing(fade, { toValue: 0, duration: 300, easing: Easing.out(Easing.quad), useNativeDriver: true })
        .start(() => { if (alive) setGone(true); });
    });
    return () => { alive = false; };
  }, [ready, minDone, fade]);

  if (gone) return null;
  const scale = pop.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] });
  return (
    <Animated.View accessible accessibilityLabel="전운시" style={[StyleSheet.absoluteFill, { backgroundColor: SPLASH_BG, alignItems: 'center', justifyContent: 'center', opacity: fade, zIndex: 100 }]}>
      <Animated.View style={{ opacity: pop, transform: [{ scale }] }}>
        <Image source={LOGO} style={{ width: 320, height: 320 }} resizeMode="contain" />
      </Animated.View>
    </Animated.View>
  );
}

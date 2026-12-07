// 웰컴 (길드 가입 직후). 2026-12-07 이시은 요청: 크고 느리게 떨어지는 컨페티 + '환영해요!' + '시작하기' 버튼.
// '시작하기'를 누르면 가입 단계에서 모은 값을 지우고 홈으로 간다 (뒤로가기로 가입 단계에 돌아오지 않게).
import { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useDraft } from '../../src/onboarding/draft';
import { BottomArea, PrimaryButton, Txt, colors, useGo } from '../../src/ui/kit';
import { Confetti } from '../../src/ui/interaction';

const LOGO = require('../../assets/publish/logo.png');

export default function Welcome() {
  const router = useRouter();
  const go = useGo();
  const { draft, reset } = useDraft();
  const nickname = draft.nickname;
  const enter = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(enter, { toValue: 1, duration: 700, delay: 200, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [enter]);

  const start = () => {
    reset();
    if (router.canDismiss()) router.dismissAll();
    go('Home', undefined, { replace: true });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Animated.View style={{
        flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, paddingBottom: 80, gap: 14,
        opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }],
      }}>
        <Animated.Image source={LOGO} accessibilityIgnoresInvertColors style={{ width: 160, height: 160, marginBottom: 8 }} />
        <Txt accessibilityRole="header" face="display" size={36} align="center" color={colors.accent}>환영해요!</Txt>
        <Txt size={16} lh={1.5} align="center" color={colors.textSecondary}>
          {nickname ? `${nickname}님, ` : ''}길드와 함께{'\n'}오늘부터 운동을 시작해 봐요.
        </Txt>
      </Animated.View>

      {/* 크고 느리게 (기본 2.6초 → 6초, 조각 1.8배) */}
      <Confetti count={40} duration={6000} scale={1.8} spread={0.45} />

      <BottomArea><PrimaryButton label="시작하기" onPress={start} /></BottomArea>
    </View>
  );
}

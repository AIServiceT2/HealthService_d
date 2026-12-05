// 시안: design 2/screens/Intro3.html (02 소개·가입 · 소개 3)
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Img, Txt, colors } from '../../src/ui/kit';
import { IntroFrame } from '../../src/onboarding/design';

// MingCute 하트
const HEART = 'M18.494 3.801c2.095 1.221 3.569 3.7 3.504 6.592C21.86 16.5 13.5 21 12 21s-9.861-4.5-9.998-10.607c-.065-2.892 1.409-5.37 3.504-6.592C7.466 2.66 9.928 2.653 12 4.338c2.072-1.685 4.534-1.679 6.494-.537';

export default function Intro3() {
  return (
    <IntroFrame next="Intro1" page={2} title="오늘의 운동, 결과 카드로 남깁니다" desc={'운동이 끝나면 리플레이와 결과 카드로\n성장을 바로 확인할 수 있습니다.'}>
      {/* 기울어진 결과 카드 */}
      <View
        style={{
          position: 'absolute', left: 112, top: 180, width: 172, height: 206, paddingTop: 12, paddingHorizontal: 12, paddingBottom: 40,
          borderRadius: 16, backgroundColor: colors.surface2, transform: [{ rotate: '-6deg' }],
          shadowColor: '#000000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.5, shadowRadius: 24, elevation: 10,
        }}
      >
        <View style={{ flex: 1, borderRadius: 10, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }} />
      </View>
      <Img src="boy_kick_r" style={{ position: 'absolute', left: 118, top: 206, width: 150, height: 132, transform: [{ rotate: '-6deg' }] }} />
      <Svg width={30} height={30} viewBox="0 0 24 24" style={{ position: 'absolute', left: 262, top: 186 }}>
        <Path d={HEART} fill={colors.accent} fillRule="evenodd" />
      </Svg>
      <Svg width={22} height={22} viewBox="0 0 24 24" style={{ position: 'absolute', left: 104, top: 322 }}>
        <Path d={HEART} fill={colors.accent} fillRule="evenodd" />
      </Svg>
      <View style={{ position: 'absolute', left: 250, top: 324, height: 28, paddingHorizontal: 10, borderRadius: 999, backgroundColor: colors.accent, justifyContent: 'center', transform: [{ rotate: '6deg' }] }}>
        <Txt w={800} size={13} color={colors.onAccent} style={{ lineHeight: 28 }}>30 HIT</Txt>
      </View>
    </IntroFrame>
  );
}

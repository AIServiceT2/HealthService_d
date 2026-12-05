// 시안: design 2/screens/Intro1.html (02 소개·가입 · 소개 1)
import Svg, { Path } from 'react-native-svg';
import { View } from 'react-native';
import { Img, colors } from '../../src/ui/kit';
import { IntroFrame } from '../../src/onboarding/design';

// MingCute 별
const STAR = 'M10.92 2.868a1.25 1.25 0 0 1 2.16 0l2.795 4.798 5.428 1.176a1.25 1.25 0 0 1 .667 2.054l-3.7 4.141.56 5.525a1.25 1.25 0 0 1-1.748 1.27L12 19.592l-5.082 2.24a1.25 1.25 0 0 1-1.748-1.27l.56-5.525-3.7-4.14a1.25 1.25 0 0 1 .667-2.055l5.428-1.176z';

export default function Intro1() {
  return (
    <IntroFrame next="Intro2" page={0} title="함께라면 운동이 즐겁습니다" desc={'혼자서는 어려운 운동, 길드원과 함께하며\n습관으로 만들어 보십시오.'}>
      <Svg width={30} height={30} viewBox="0 0 24 24" style={{ position: 'absolute', left: 236, top: 176 }}>
        <Path d={STAR} fill={colors.accent} fillRule="evenodd" />
      </Svg>
      <View style={{ position: 'absolute', left: 80, top: 196, width: 10, height: 10, borderRadius: 999, backgroundColor: colors.accentDark }} />
      {/* 캐릭터 발밑 그림자 */}
      <View style={{ position: 'absolute', left: 106, top: 362, width: 84, height: 12, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }} />
      <View style={{ position: 'absolute', left: 204, top: 362, width: 84, height: 12, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }} />
      <Img src="char_boy" style={{ position: 'absolute', left: 96, top: 216, width: 100, height: 152 }} />
      <Img src="char_girl" style={{ position: 'absolute', left: 194, top: 216, width: 100, height: 152 }} />
    </IntroFrame>
  );
}

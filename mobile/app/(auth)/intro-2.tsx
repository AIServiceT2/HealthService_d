// 시안: design 2/screens/Intro2.html (02 소개·가입 · 소개 2)
import { View } from 'react-native';
import { Img, colors } from '../../src/ui/kit';
import { Avatar, IntroFrame } from '../../src/onboarding/design';

export default function Intro2() {
  return (
    <IntroFrame next="Intro3" page={1} title="운동한 만큼 캐릭터가 싸웁니다" desc={'카메라가 센 횟수만큼 내 캐릭터가\n주간 보스를 공격합니다.'}>
      <View style={{ position: 'absolute', left: 268, top: 170, width: 12, height: 12, borderRadius: 999, backgroundColor: colors.accentDark }} />
      {/* 보스 */}
      <View style={{ position: 'absolute', left: 105, top: 190, width: 180, height: 180, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }} />
      <Img src="boss_attack" style={{ position: 'absolute', left: 112, top: 196, width: 168, height: 168 }} />
      {/* 길드원 캐릭터 */}
      <Avatar left={70} top={300} size={56} ring={colors.accent} src="char_boy" />
      <Avatar left={240} top={196} size={60} ring={colors.accent} src="char_girl" />
      <Avatar left={256} top={326} size={44} ring={colors.accentDark} src="char_boy" />
    </IntroFrame>
  );
}

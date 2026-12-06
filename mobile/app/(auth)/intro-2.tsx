// 소개 2: 운동한 만큼 캐릭터가 주간 보스를 공격한다 (F-03·F-05). 2026-12-06 이시은 요청(참고 이미지 6): 폰 화면 그림 + 태그.
import { View } from 'react-native';
import { Img, Txt, colors } from '../../src/ui/kit';
import { FloatTag, IntroFrame, PhoneMock } from '../../src/onboarding/design';

export default function Intro2() {
  return (
    <IntroFrame prev="Intro1" next="Intro3" page={1} title={'운동한 만큼\n캐릭터가 싸워요'} desc={'카메라가 센 횟수만큼 내 캐릭터가\n길드의 주간 보스를 공격합니다.'}>
      <PhoneMock title="주간 보스">
        <Img src="boss_reaper" style={{ position: 'absolute', left: 34, top: 12, width: 150, height: 150 }} />
        {/* 보스 체력 */}
        <View style={{ position: 'absolute', left: 16, right: 16, top: 170, gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Txt size={10} color="#98989F">남은 체력</Txt>
            <Txt w={700} size={10}>62%</Txt>
          </View>
          <View style={{ height: 8, borderRadius: 999, backgroundColor: '#2C2C2E', overflow: 'hidden' }}>
            <View style={{ width: '62%', height: '100%', backgroundColor: colors.accent }} />
          </View>
        </View>
        <View style={{ position: 'absolute', left: 14, right: 14, bottom: 14, height: 34, borderRadius: 999, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Txt w={700} size={12} color={colors.onAccent}>충격파 스톰프 ×30</Txt>
        </View>
      </PhoneMock>
      <FloatTag left={24} top={306} label="#30 COMBO" rotate={-4} />
      <FloatTag left={210} top={292} label="#주간 보스" rotate={3} />
      <FloatTag left={44} top={372} label="#보상은 한 번만" />
      <FloatTag left={214} top={364} label="#길드 공동 공격" rotate={-2} />
    </IntroFrame>
  );
}

// 소개 3: 리플레이·결과 카드·교정 코멘트, 길드원과 함께 (F-06·F-13·F-01). 2026-12-06 이시은 요청(참고 이미지 6): 폰 화면 그림 + 태그.
import { View } from 'react-native';
import { Img, Txt, colors } from '../../src/ui/kit';
import { FloatTag, IntroFrame, PhoneMock } from '../../src/onboarding/design';

export default function Intro3() {
  return (
    <IntroFrame prev="Intro2" next="Intro1" page={2} title={'결과 카드로 남기고\n길드와 이어 가요'} desc={'운동이 끝나면 리플레이와 결과 카드,\n다음에 고칠 점까지 바로 확인해요.'}>
      <PhoneMock title="전투 결과">
        <View style={{ position: 'absolute', left: 14, right: 14, top: 12, height: 150, borderRadius: 16, backgroundColor: '#1C1C1E', overflow: 'hidden' }}>
          <Img src="boy_kick" style={{ position: 'absolute', left: 30, top: 10, width: 140, height: 124 }} />
          <View style={{ position: 'absolute', right: 8, top: 8, height: 22, paddingHorizontal: 8, borderRadius: 999, backgroundColor: colors.accent, justifyContent: 'center' }}>
            <Txt w={700} size={11} color={colors.onAccent}>30 HIT</Txt>
          </View>
        </View>
        {/* 결과 카드 수치 줄 */}
        <View style={{ position: 'absolute', left: 14, right: 14, top: 172, flexDirection: 'row', gap: 6 }}>
          {['경험치', '피해', '아이템'].map((k) => (
            <View key={k} style={{ flex: 1, height: 38, borderRadius: 10, borderWidth: 1, borderColor: '#38383A', alignItems: 'center', justifyContent: 'center' }}>
              <Txt size={9} color="#98989F">{k}</Txt>
            </View>
          ))}
        </View>
        <View style={{ position: 'absolute', left: 14, right: 14, bottom: 14, height: 34, borderRadius: 999, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Txt w={700} size={12} color={colors.onAccent}>리플레이 보기</Txt>
        </View>
      </PhoneMock>
      <FloatTag left={28} top={306} label="#리플레이" rotate={-4} />
      <FloatTag left={208} top={294} label="#결과 카드" rotate={3} />
      <FloatTag left={40} top={372} label="#자세 교정 코멘트" />
      <FloatTag left={226} top={362} label="#길드원과 함께" rotate={-2} />
    </IntroFrame>
  );
}

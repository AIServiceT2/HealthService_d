// 소개 1: 카메라가 렙을 센다 (F-02·F-11 즉시 피드백). 2026-12-06 이시은 요청(참고 이미지 6): 기능을 폰 화면 그림 + 태그로 보여 준다.
import { View } from 'react-native';
import Svg, { Circle, G, Line } from 'react-native-svg';
import { Img, Txt, colors } from '../../src/ui/kit';
import { FloatTag, IntroFrame, PhoneMock } from '../../src/onboarding/design';

// 관절선 (시작 화면과 같은 시안 좌표, viewBox 30 110 540 865)
const BONES: [number, number, number, number][] = [
  [300, 262, 215, 295], [300, 262, 385, 295], [215, 295, 150, 420], [150, 420, 85, 560], [385, 295, 450, 420],
  [450, 420, 515, 560], [215, 295, 255, 525], [385, 295, 345, 525], [255, 525, 345, 525], [255, 525, 240, 730],
  [240, 730, 238, 915], [345, 525, 360, 730], [360, 730, 362, 915],
];
const JOINTS: [number, number][] = [
  [215, 295], [385, 295], [150, 420], [450, 420], [255, 525], [345, 525], [240, 730], [360, 730], [238, 915], [362, 915],
];

export default function Intro1() {
  return (
    <IntroFrame prev="Intro3" next="Intro2" page={0} title={'카메라가 세는\n맨몸 운동'} desc={'카메라 앞에서 맨몸 운동을 하면 AI가 한 개씩 세고\n인정 여부를 바로 알려 줘요.'}>
      <PhoneMock title="스쿼트 30회">
        {/* 카메라 화면: 몸 + 관절선 */}
        <Img src="start_body_3d" style={{ position: 'absolute', left: 54, top: 18, width: 110, height: 176 }} />
        <Svg width={110} height={176} viewBox="30 110 540 865" style={{ position: 'absolute', left: 54, top: 18 }}>
          <G stroke={colors.accent} strokeWidth={8} strokeLinecap="round" fill="none">
            {BONES.map(([x1, y1, x2, y2], i) => <Line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />)}
          </G>
          <G fill={colors.accent}>{JOINTS.map(([cx, cy], i) => <Circle key={i} cx={cx} cy={cy} r={14} />)}</G>
        </Svg>
        {/* 인정 횟수 */}
        <View style={{ position: 'absolute', left: 10, top: 10, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, backgroundColor: '#000000' }}>
          <Txt w={700} size={22} color={colors.accent}>12<Txt size={11} color="#98989F"> / 30</Txt></Txt>
        </View>
        {/* 이번 렙 판정 (화면 안의 고른 태그) */}
        <View style={{ position: 'absolute', left: 14, right: 14, bottom: 14, height: 34, borderRadius: 999, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Txt w={700} size={12} color={colors.onAccent}>12번째 · 인정</Txt>
        </View>
      </PhoneMock>
      <FloatTag left={22} top={318} label="#가동범위 인정" rotate={-3} />
      <FloatTag left={206} top={300} label="#실시간 카운트" rotate={3} />
      <FloatTag left={58} top={378} label="#얼굴은 빼고" />
      <FloatTag left={196} top={368} label="#영상 저장 안 함" rotate={-2} />
    </IntroFrame>
  );
}

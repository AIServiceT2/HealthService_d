// 비밀번호 찾기 2단계 · 인증 코드 확인 (시안 'VerifyCode').
// TODO: 비밀번호 재설정 API 없음 — 코드 칸은 시안 그대로 정적 표시, '다음 화면' 링크로만 넘어간다.
import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { BackButton, Screen, Tap, Txt, colors } from '../../src/ui/kit';
import { StepArt, StepBar } from '../../src/onboarding/design';

// 코드 칸 6개: [글자, 테두리 색, 테두리 두께] (시안 그대로 정적 표시)
const CELLS: [string | null, string, number][] = [
  ['1', '#FFFFFF', 1.5], ['3', '#FFFFFF', 1.5], ['3', '#FFFFFF', 1.5],
  [null, colors.accent, 2], ['', '#4C5A2B', 1.5], ['', colors.surface2, 1.5],
];

export default function VerifyCode() {
  return (
    <Screen>
      <BackButton to="ForgotPassword" style={{ top: 76 }} />
      <StepBar done={2} />

      {/* 편지 그림 */}
      <StepArt>
        <Svg width={60} height={56} viewBox="0 0 60 56" fill="none">
          <Rect x={10} y={4} width={38} height={26} rx={4} stroke="#FFFFFF" strokeWidth={3} />
          <Circle cx={18} cy={13} r={2.5} fill="#FFFFFF" />
          <Circle cx={25} cy={13} r={2.5} fill="#FFFFFF" />
          <Circle cx={32} cy={13} r={2.5} fill="#FFFFFF" />
          <Path d="M4 26v24h52V26" stroke="#FFFFFF" strokeWidth={3.2} strokeLinejoin="round" />
          <Path d="M4 26l26 16 26-16" stroke="#FFFFFF" strokeWidth={3.2} strokeLinejoin="round" />
          <Circle cx={54} cy={20} r={4} fill={colors.accent} />
        </Svg>
      </StepArt>

      <View style={{ position: 'absolute', left: 20, right: 20, top: 228, gap: 8 }}>
        <Txt face="display" size={24} style={{ lineHeight: 32 }}>이메일을 확인해 주십시오</Txt>
        <Txt size={14} color={colors.textSecondary} lh={1.6}>
          아래 이메일로 보낸 6자리 코드를 입력해 주십시오{'\n'}
          <Txt w={700} size={14} color={colors.text}>[이메일]</Txt>{/* TODO: 값 미정 */}
        </Txt>
      </View>

      <View style={{ position: 'absolute', left: 20, right: 20, top: 344, gap: 16 }}>
        {/* 인증 코드 6자리 */}
        <View accessibilityLabel="인증 코드 6자리" style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {CELLS.map(([ch, border, bw], i) => (
            <View key={i} style={{ width: 48, height: 58, borderRadius: 14, borderWidth: bw, borderColor: border, alignItems: 'center', justifyContent: 'center' }}>
              {ch === null ? <View style={{ width: 2, height: 22, backgroundColor: colors.accent }} /> : ch ? <Txt face="display" size={22}>{ch}</Txt> : null}
            </View>
          ))}
        </View>
        <Txt size={13} color={colors.textTertiary} align="center" style={{ marginTop: 12 }}>
          받지 못하셨습니까? <Txt size={13} color={colors.textDisabled}>0:20 후 다시 보내기</Txt>
        </Txt>
        <Tap to="ResetPassword" style={{ alignSelf: 'center' }}>
          <Txt size={13} color={colors.accent}>시안용 · 다음 화면 →</Txt>
        </Tap>
      </View>
    </Screen>
  );
}

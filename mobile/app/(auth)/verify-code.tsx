// 비밀번호 찾기 2단계 · 인증 코드 확인 (시안 'VerifyCode').
// TODO(API 없음): 비밀번호 재설정(인증 코드 발송·확인) API가 없다 — 코드 칸은 빈 칸으로 정적 표시, '다음 화면' 링크로만 넘어간다.
// 이메일은 비밀번호 찾기 화면이 params.email로 넘겨 주면 그 값을, 없으면 '입력하신 이메일'을 보여 준다.
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { BackButton, ICON, Icon, Screen, Tap, Txt, colors } from '../../src/ui/kit';
import { StepArt, StepBar } from '../../src/onboarding/design';

// 코드 칸 6개: [글자, 테두리 색, 테두리 두께]. 받은 코드가 없으니 모두 빈 칸, 첫 칸에 커서(null)
const CELLS: [string | null, string, number][] = [
  [null, colors.accent, 2], ['', '#4C5A2B', 1.5], ['', colors.surface2, 1.5],
  ['', colors.surface2, 1.5], ['', colors.surface2, 1.5], ['', colors.surface2, 1.5],
];

export default function VerifyCode() {
  const { email } = useLocalSearchParams<{ email?: string }>();
  const shown = typeof email === 'string' && email.trim() ? email.trim() : '입력하신 이메일';
  return (
    <Screen>
      <BackButton to="ForgotPassword" style={{ top: 76 }} />
      <StepBar done={2} />

      {/* 편지 그림 */}
      <StepArt>
        {/* MingCute mail_line (2026-12-06: 직접 그린 편지 그림 → 공식 MingCute) */}
        <View>
          <Icon d={ICON.mail} size={56} color="#FFFFFF" />
          <View style={{ position: 'absolute', right: 0, top: 6, width: 10, height: 10, borderRadius: 999, backgroundColor: colors.accent }} />
        </View>
      </StepArt>

      <View style={{ position: 'absolute', left: 20, right: 20, top: 228, gap: 8 }}>
        <Txt face="display" size={24} style={{ lineHeight: 32 }}>이메일을 확인해 주십시오</Txt>
        <Txt size={14} color={colors.textSecondary} lh={1.6}>
          아래 이메일로 보낸 6자리 코드를 입력해 주십시오{'\n'}
          <Txt w={700} size={14} color={colors.text}>{shown}</Txt>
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

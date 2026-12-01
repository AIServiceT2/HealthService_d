// 비밀번호 찾기 3단계 · 새 비밀번호 (시안 'ResetPassword').
// TODO: 비밀번호 재설정 API 없음 — 입력은 받지만 저장하지 않는다.
import { View } from 'react-native';
import Svg, { Circle, Rect } from 'react-native-svg';
import { BackButton, ICON, Icon, PrimaryButton, Screen, Tap, Txt, colors } from '../../src/ui/kit';
import { ICON_B, PillField, StepArt, StepBar, StepTitle } from '../../src/onboarding/design';

// 조건 한 줄 (빈 동그라미 + 글자)
function Rule({ label }: { label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ width: 16, height: 16, borderRadius: 999, borderWidth: 1.5, borderColor: colors.borderStrong }} />
      <Txt size={13} color={colors.textTertiary}>{label}</Txt>
    </View>
  );
}

export default function ResetPassword() {
  return (
    <Screen>
      <BackButton to="VerifyCode" style={{ top: 76 }} />
      <StepBar done={3} />

      {/* 열쇠 그림 */}
      <StepArt>
        <Svg width={64} height={40} viewBox="0 0 64 40">
          <Circle cx={14} cy={20} r={11} fill="#FFFFFF" />
          <Circle cx={14} cy={20} r={4} fill="#000000" />
          <Rect x={22} y={16} width={38} height={8} rx={4} fill="#FFFFFF" />
          <Rect x={50} y={20} width={6} height={10} rx={2} fill={colors.accent} />
        </Svg>
      </StepArt>

      <StepTitle title="새 비밀번호 만들기">이전에 쓰지 않은 비밀번호로 정해 주십시오. 다음에 로그인할 때 필요합니다.</StepTitle>

      <View style={{ position: 'absolute', left: 20, right: 20, top: 344, gap: 16 }}>
        <PillField
          icon={ICON_B.lock} placeholder="새 비밀번호" secure focused autoFocus autoCapitalize="none"
          right={(
            <Tap label="비밀번호 보기" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Icon d={ICON.eyeOff} size={20} color={colors.textTertiary} />
            </Tap>
          )}
        />
        <PillField icon={ICON_B.key} placeholder="비밀번호 확인" secure autoCapitalize="none" />
        {/* 비밀번호 강도 */}
        <View accessibilityLabel="비밀번호 강도" style={{ marginTop: 4, flexDirection: 'row', gap: 8, paddingHorizontal: 6 }}>
          {[0, 1, 2, 3].map((i) => <View key={i} style={{ flex: 1, height: 4, borderRadius: 999, backgroundColor: colors.surface2 }} />)}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6 }}>
          <Rule label="6자 이상" />
          <Rule label="비밀번호 일치" />
        </View>
        <View style={{ marginTop: 8 }}>
          <PrimaryButton label="비밀번호 재설정" to="PasswordDone" style={{ alignSelf: 'center', opacity: 0.55 }} />
        </View>
      </View>
    </Screen>
  );
}

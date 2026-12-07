// 비밀번호 찾기 1단계 (시안 'ForgotPassword').
// TODO: 비밀번호 재설정 API 없음 — 지금은 화면만 있고 코드를 보내지 않는다.
import { useState } from 'react';
import { View } from 'react-native';
import { BackButton, ICON, Icon, PrimaryButton, Screen, Tap, Txt, colors } from '../../src/ui/kit';
import { ICON_B, PillField, StepArt, StepBar, StepTitle } from '../../src/onboarding/design';
import { isEmail } from '../../src/onboarding/rules';

export default function ForgotPassword() {
  const [email, setEmail] = useState(''); // 인증 코드 화면에 보여 줄 이메일 (TODO(API 없음): 코드 보내기)
  return (
    <Screen>
      <BackButton to="SignIn" style={{ top: 76 }} />
      <StepBar done={1} />

      {/* 자물쇠 그림 */}
      <StepArt>
        {/* MingCute lock_line (2026-12-06: 직접 그린 자물쇠 → 공식 MingCute) */}
        <Icon d={ICON.lock} size={56} color="#FFFFFF" />
      </StepArt>

      <StepTitle title="비밀번호를 잊으셨습니까?">괜찮습니다. 계정 이메일을 입력하면 6자리 코드를 보내 드립니다.</StepTitle>

      <View style={{ position: 'absolute', left: 20, right: 20, top: 344, gap: 16 }}>
        <PillField icon={ICON_B.mail} placeholder="이메일" value={email} onChangeText={setEmail} focused autoFocus keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
        <PrimaryButton label="코드 보내기" to="VerifyCode" params={{ email: email.trim() }} disabled={!isEmail(email)} style={{ alignSelf: 'center' }} />
        <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
          <Txt size={13} color={colors.textTertiary}>기억나셨습니까? </Txt>
          <Tap to="SignIn"><Txt w={700} size={13}>로그인</Txt></Tap>
        </View>
      </View>
    </Screen>
  );
}

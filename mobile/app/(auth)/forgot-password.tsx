// 비밀번호 찾기 1단계 (시안 'ForgotPassword').
// TODO: 비밀번호 재설정 API 없음 — 지금은 화면만 있고 코드를 보내지 않는다.
import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { BackButton, PrimaryButton, Screen, Tap, Txt, colors } from '../../src/ui/kit';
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
        <Svg width={56} height={56} viewBox="0 0 56 56">
          <Rect x={8} y={24} width={32} height={26} rx={6} fill="#FFFFFF" />
          <Path d="M14 24v-6a10 10 0 0 1 20 0v6" fill="none" stroke="#FFFFFF" strokeWidth={5} />
          <Circle cx={24} cy={35} r={3.5} fill="#000000" />
          <Rect x={22.5} y={36} width={3} height={7} rx={1.5} fill="#000000" />
        </Svg>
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

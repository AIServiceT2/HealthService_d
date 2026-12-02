// 회원가입 (시안 'Login' = 회원가입 화면, 가입 3단계). 이메일·비밀번호만 모으고,
// 실제 가입(API-001)은 닉네임을 받는 이름 단계(NameStep)에서 한다.
// 다음 화면은 시안대로 온보딩 질문(OnboardQ1). Apple·Google·카카오 가입은 API가 없어 누르면 안내만 한다.
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { useDraft } from '../../src/onboarding/draft';
import { isEmail, isPassword } from '../../src/onboarding/rules';
import { ErrorLine, LabeledInput, OrDivider, SocialRow } from '../../src/onboarding/design';
import { ICON, Icon, PrimaryButton, Screen, Tap, Txt, colors, useGo } from '../../src/ui/kit';

export default function Signup() {
  const go = useGo();
  const { draft, update } = useDraft();
  const [email, setEmail] = useState(draft.email);
  const [password, setPassword] = useState(draft.password);
  const [confirm, setConfirm] = useState(draft.password);
  const [agreed, setAgreed] = useState(!!draft.password); // 이미 이 단계를 지났으면 동의한 것
  const [touched, setTouched] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const emailError = touched && !isEmail(email) ? '이메일 형식을 확인해 주세요.' : null;
  const passwordError = touched && !isPassword(password) ? '비밀번호는 8~64자로 입력해 주세요.' : null;
  const confirmError = touched && isPassword(password) && confirm !== password ? '비밀번호가 서로 달라요.' : null;
  const agreeError = touched && !agreed ? '약관에 동의해야 가입할 수 있어요.' : null;

  const next = () => {
    setTouched(true);
    if (!isEmail(email) || !isPassword(password) || confirm !== password || !agreed) return;
    // 이메일이 바뀌면 새로 가입해야 하므로 '가입됨' 표시를 지운다
    update({ email: email.trim(), password, signedUp: draft.signedUp && draft.email === email.trim() });
    go('OnboardQ1');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        {/* 제목 */}
        <View style={{ position: 'absolute', left: 20, right: 20, top: 140, alignItems: 'center', gap: 8 }}>
          <Txt accessibilityRole="header" face="display" size={24} align="center">회원가입</Txt>
          <Txt size={13} color={colors.textSecondary} align="center" style={{ lineHeight: 19.5 }}>아래 정보를 입력하거나{'\n'}다른 계정으로 가입해 주십시오</Txt>
        </View>

        <View style={{ position: 'absolute', left: 20, right: 20, top: 240, gap: 16 }}>
          <LabeledInput label="이메일" value={email} onChangeText={setEmail} placeholder="example@email.com" error={emailError}
            keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" />
          <LabeledInput label="비밀번호" password value={password} onChangeText={setPassword} placeholder="8자 이상" error={passwordError}
            autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />
          <LabeledInput label="비밀번호 확인" password value={confirm} onChangeText={setConfirm} placeholder="한 번 더 입력" error={confirmError}
            autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" onSubmitEditing={next} />

          {/* 약관 동의 */}
          <View style={{ gap: 6 }}>
            <Pressable
              accessibilityRole="checkbox" accessibilityState={{ checked: agreed }} accessibilityLabel="이용약관 및 개인정보 처리방침에 동의합니다"
              onPress={() => setAgreed((v) => !v)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
            >
              <View style={[
                { width: 20, height: 20, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
                agreed ? { backgroundColor: colors.accent } : { borderWidth: 1.5, borderColor: colors.textDisabled },
              ]}>
                {agreed && <Icon d={ICON.check} size={12} color="#000000" />}
              </View>
              <Txt size={13}>
                {/* TODO: 약관 문서 화면 없음 */}
                <Txt w={700} size={13} color={colors.accent} style={{ textDecorationLine: 'underline' }}>이용약관 및 개인정보 처리방침</Txt>에 동의합니다
              </Txt>
            </Pressable>
            <ErrorLine>{agreeError}</ErrorLine>
          </View>

          <View style={{ marginTop: 8, alignItems: 'center' }}>
            <PrimaryButton label="회원가입" onPress={next} />
          </View>

          <OrDivider label="또는 다른 방법으로 가입" style={{ marginTop: 16 }} />
          {/* TODO: 소셜 가입 API 없음 */}
          <SocialRow onPress={() => setNotice('이 방법은 아직 쓸 수 없어요. 이메일로 가입해 주세요.')} />
          <ErrorLine align="center">{notice}</ErrorLine>
        </View>

        {/* 로그인 링크 */}
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 48, flexDirection: 'row', justifyContent: 'center' }}>
          <Txt size={13} color={colors.textSecondary}>이미 계정이 있습니까? </Txt>
          <Tap to="SignIn" label="로그인">
            <Txt w={700} size={13} color={colors.accent} style={{ textDecorationLine: 'underline' }}>로그인</Txt>
          </Tap>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

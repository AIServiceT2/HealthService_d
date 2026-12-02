// 로그인 (시안 'SignIn'). API-002 로그인 → API-005로 캐릭터 유무를 보고 홈 또는 캐릭터 만들기로 보낸다.
// 로그인 뒤 홈으로. 출석 알림 팝업은 홈에 들어올 때 하루 한 번 뜬다 (src/attendance/useAttendancePrompt.ts).
// Apple·Google·카카오 로그인은 API가 없어 누르면 안내만 한다.
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { useRouter } from 'expo-router';
import { HttpError } from '../../src/api/http';
import { api } from '../../src/auth/session';
import { isEmail } from '../../src/onboarding/rules';
import { ErrorLine, LabeledInput, OrDivider, SocialRow } from '../../src/onboarding/design';
import { PrimaryButton, Screen, Tap, Txt, colors, useGo } from '../../src/ui/kit';

export default function SignIn() {
  const router = useRouter();
  const go = useGo();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = isEmail(email) && password.length > 0;

  const login = async () => {
    if (!ready || busy) return;
    setBusy(true); setError(null);
    try {
      await api.login(email.trim(), password);
      const me = await api.me();
      if (router.canDismiss()) router.dismissAll();
      if (me.hasCharacter) go('Home', undefined, { replace: true });
      else go('CharacterCreate', { existing: '1' }, { replace: true });
    } catch (e) {
      setError(e instanceof HttpError && e.status === 401 ? '이메일 또는 비밀번호가 맞지 않아요.' : e instanceof Error ? e.message : '로그인하지 못했어요.');
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        {/* 제목 */}
        <View style={{ position: 'absolute', left: 20, right: 20, top: 196, alignItems: 'center', gap: 8 }}>
          <Txt accessibilityRole="header" face="display" size={24} align="center" style={{ lineHeight: 32 }}>로그인</Txt>
          <Txt size={13} color={colors.textSecondary} lh={1.5} align="center">다시 오신 것을 환영합니다</Txt>
        </View>

        <View style={{ position: 'absolute', left: 20, right: 20, top: 296, gap: 16 }}>
          <LabeledInput label="이메일" value={email} onChangeText={setEmail} placeholder="example@email.com"
            keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" />
          <LabeledInput label="비밀번호" password value={password} onChangeText={setPassword} placeholder="비밀번호 입력"
            autoCapitalize="none" autoComplete="current-password" textContentType="password" onSubmitEditing={login} />
          <Tap to="ForgotPassword" label="비밀번호를 잊으셨습니까?" disabled={busy} style={{ alignSelf: 'flex-end', marginTop: -6 }}>
            <Txt w={700} size={13} color={colors.accent} style={{ textDecorationLine: 'underline' }}>비밀번호를 잊으셨습니까?</Txt>
          </Tap>
          <ErrorLine align="center">{error}</ErrorLine>
          <View style={{ marginTop: 12 }}>
            <PrimaryButton label="로그인" onPress={login} loading={busy} disabled={!ready} style={{ alignSelf: 'center' }} />
          </View>
          <OrDivider label="또는 다른 방법으로 로그인" style={{ marginTop: 20 }} />
          {/* TODO: 소셜 로그인 API 없음 */}
          <SocialRow onPress={() => setError('이 방법은 아직 쓸 수 없어요. 이메일로 로그인해 주세요.')} />
        </View>

        {/* 회원가입 */}
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 48, flexDirection: 'row', justifyContent: 'center' }}>
          <Txt size={13} color={colors.textSecondary}>계정이 없으십니까? </Txt>
          <Tap to="AgeStep" label="회원가입" disabled={busy}>
            <Txt w={700} size={13} color={colors.accent} style={{ textDecorationLine: 'underline' }}>회원가입</Txt>
          </Tap>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

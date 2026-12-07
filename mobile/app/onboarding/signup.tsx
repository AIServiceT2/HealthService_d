// 회원가입 (시안 'Login' = 회원가입 화면). 이메일·비밀번호만 모으고,
// 실제 가입(API-001)은 닉네임을 받는 이름 단계(NameStep)에서 한다.
// 2026-12-02 순서 변경: 소개 → 회원가입 → 생년월일 → 성별 → 온보딩 질문. Apple·Google·카카오 가입은 API가 없어 누르면 안내만 한다.
// 이메일 형식·비밀번호 8자 이상·비밀번호 일치·약관 동의가 모두 맞아야 '회원가입' 버튼이 눌린다.
// 2026-12-06: 이미 가입된 이메일은 이 화면에서 바로 알린다 ([추가] POST /auth/email-check). 이메일 칸을 벗어날 때와 '회원가입'을 누를 때 확인한다.
// 2026-12-07 이시은 요청: 틀린 이메일·이미 가입된 이메일은 빨간 테두리 + 옆으로 흔들기. 이미 가입된 이메일은 스낵바 경고만 하고 로그인 화면으로 옮기지 않는다.
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { HttpError } from '../../src/api/http';
import { api } from '../../src/auth/session';
import { errorMessage } from '../../src/game/useLoad';
import { useDraft } from '../../src/onboarding/draft';
import { isEmail, isPassword } from '../../src/onboarding/rules';
import { LabeledInput, OrDivider, SocialRow } from '../../src/onboarding/design';
import { BackButton, ICON, Icon, PrimaryButton, Screen, Tap, Txt, colors, useGo } from '../../src/ui/kit';
import { Checkbox } from '../../src/ui/interaction';
import { snack } from '../../src/ui/snack';

export default function Signup() {
  const go = useGo();
  const { draft, update } = useDraft();
  const [email, setEmail] = useState(draft.email);
  const [password, setPassword] = useState(draft.password);
  const [confirm, setConfirm] = useState(draft.password);
  const [agreed, setAgreed] = useState(!!draft.password); // 이미 이 단계를 지났으면 동의한 것
  // 입력을 시작한 칸만 오류를 보여 준다 (빈 칸에는 오류를 띄우지 않음)
  const [taken, setTaken] = useState<string | null>(null); // 이미 가입된 것으로 확인한 이메일
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [shake, setShake] = useState(0); // 바뀔 때마다 이메일 칸이 흔들린다
  const shakeEmail = () => setShake((n) => n + 1);
  const isTaken = !!taken && taken === email.trim().toLowerCase();
  const emailError = email.length > 0 && !isEmail(email) ? '이메일 형식을 확인해 주세요.'
    : isTaken ? '이미 가입된 이메일이에요. 아래에서 로그인해 주세요.' : null;
  const passwordError = password.length > 0 && !isPassword(password) ? '비밀번호는 8~64자로 입력해 주세요.' : null;
  const confirmError = confirm.length > 0 && confirm !== password ? '비밀번호가 서로 달라요.' : null;
  const ready = isEmail(email) && isPassword(password) && confirm === password && agreed && !isTaken;

  /** 이미 가입된 이메일이면 false. 이 기기에서 방금 가입한 이메일(가입됨 표시)은 확인하지 않는다 */
  const checkEmail = async (): Promise<boolean> => {
    const value = email.trim();
    if (value.length > 0 && !isEmail(value)) { shakeEmail(); return false; }
    if (!isEmail(value) || (draft.signedUp && draft.email === value)) return true;
    setChecking(true); setCheckError(null);
    try {
      const ok = await api.emailAvailable(value);
      setTaken(ok ? null : value.toLowerCase());
      // 이미 가입된 이메일: 경고만 하고 이 화면에 둔다 (2026-12-07 이시은 요청. 전에는 로그인 화면으로 옮겼음)
      if (!ok) {
        snack('이미 가입된 이메일이에요', 'error');
        shakeEmail();
      }
      return ok;
    } catch (e) {
      // 확인을 못 해도 막지 않는다 (가입 단계에서 서버가 다시 검사함). 서버에 아직 이 API가 없으면(404) 조용히 넘어간다
      if (!(e instanceof HttpError && e.status === 404)) setCheckError(errorMessage(e, '이메일을 확인하지 못했어요.'));
      return true;
    } finally {
      setChecking(false);
    }
  };

  const next = async () => {
    if (checking) return;
    // 이메일이 틀렸거나 이미 가입된 것이면 이메일 칸을 흔든다
    if (emailError) { shakeEmail(); if (isTaken) snack('이미 가입된 이메일이에요', 'error'); return; }
    if (!ready) return;
    if (!(await checkEmail())) return;
    // 이메일이 바뀌면 새로 가입해야 하므로 '가입됨' 표시를 지운다
    update({ email: email.trim(), password, signedUp: draft.signedUp && draft.email === email.trim() });
    go('AgeStep');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        {/* 뒤로: 소개 화면으로 (입력한 값은 draft에 남지 않으니 저장 전 값은 사라짐) */}
        <BackButton fallback="Intro3" />
        {/* 제목 */}
        <View style={{ position: 'absolute', left: 20, right: 20, top: 140, alignItems: 'center', gap: 8 }}>
          <Txt accessibilityRole="header" face="display" size={24} align="center">회원가입</Txt>
          <Txt size={13} color={colors.textSecondary} align="center" style={{ lineHeight: 19.5 }}>아래 정보를 입력하거나{'\n'}다른 계정으로 가입해 주십시오</Txt>
        </View>

        <View style={{ position: 'absolute', left: 20, right: 20, top: 240, gap: 16 }}>
          <LabeledInput label="이메일" value={email} onChangeText={setEmail} placeholder="example@email.com" error={emailError} shakeKey={shake}
            onBlur={() => void checkEmail()}
            keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" />
          <LabeledInput label="비밀번호" password value={password} onChangeText={setPassword} placeholder="8자 이상" error={passwordError}
            autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />
          <LabeledInput label="비밀번호 확인" password value={confirm} onChangeText={setConfirm} placeholder="한 번 더 입력" error={confirmError}
            autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" onSubmitEditing={() => void next()} />

          {/* 약관 동의 */}
          <View style={{ gap: 6 }}>
            <Pressable
              accessibilityRole="checkbox" accessibilityState={{ checked: agreed }} accessibilityLabel="이용약관 및 개인정보 처리방침에 동의합니다"
              onPress={() => setAgreed((v) => !v)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
            >
              {/* 체크하면 라임으로 차며 체크 표시가 튀어 나온다 (2026-12-06 마이크로 인터랙션) */}
              <Checkbox checked={agreed} size={20} />
              <Txt size={13}>
                {/* TODO: 약관 문서 화면 없음 */}
                <Txt w={700} size={13} color={colors.accent} style={{ textDecorationLine: 'underline' }}>이용약관 및 개인정보 처리방침</Txt>에 동의합니다
              </Txt>
            </Pressable>
          </View>

          <View style={{ marginTop: 8, alignItems: 'center' }}>
            <PrimaryButton label="회원가입" onPress={() => void next()} disabled={!ready && !emailError} loading={checking} />
            {isTaken && (
              <Tap to="SignIn" label="로그인하러 가기" style={{ minHeight: 44, justifyContent: 'center', marginTop: 4 }}>
                <Txt w={700} size={14} color={colors.accent}>로그인하러 가기</Txt>
              </Tap>
            )}
            {checkError && <Txt size={12} color={colors.textTertiary} style={{ marginTop: 6 }}>{checkError}</Txt>}
          </View>

          <OrDivider label="또는 다른 방법으로 가입" style={{ marginTop: 16 }} />
          {/* 소셜 가입 API 없음 → 비활성 모양 + '준비 중' 안내 (2026-12-02) */}
          <SocialRow />
          {/* 로그인 링크. 버튼이 커지며(56) 화면 아래 고정 자리와 겹쳐서 흐름 안으로 옮김 (2026-12-07) */}
          <View style={{ marginTop: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }}>
            <Txt size={13} color={colors.textSecondary}>이미 계정이 있습니까? </Txt>
            <Tap to="SignIn" label="로그인" style={{ minHeight: 44, justifyContent: 'center' }}>
              <Txt w={700} size={13} color={colors.accent} style={{ textDecorationLine: 'underline' }}>로그인</Txt>
            </Tap>
          </View>
        </View>

      </Screen>
    </KeyboardAvoidingView>
  );
}

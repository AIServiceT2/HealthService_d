// 프로필 설정 (시안 'NameStep'). 이 이름이 닉네임이자 캐릭터 이름.
// '다음'에서 가입(API-001) → 로그인(API-002) → 캐릭터 생성(API-006)을 한 번에 한다 (src/onboarding/complete.ts).
// TODO: 프로필 사진을 받는 API 없음 — 사진 버튼은 안내만 한다.
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../../src/auth/session';
import { completeSignup } from '../../src/onboarding/complete';
import { useDraft } from '../../src/onboarding/draft';
import { NAME_MAX, NAME_MIN, isName } from '../../src/onboarding/rules';
import { BoxInput, DANGER, ErrorLine, ICON_B, QuietLink } from '../../src/onboarding/design';
import { BottomArea, Icon, PrimaryButton, Screen, SecondaryButton, Tap, Txt, colors, useGo } from '../../src/ui/kit';
import { ROUTES } from '../../src/ui/routes';

export default function Name() {
  const router = useRouter();
  const go = useGo();
  const { draft, update } = useDraft();
  const [name, setName] = useState(draft.nickname);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; backTo?: 'signup' | 'birth' } | null>(null);
  const nameError = touched && !isName(name) ? `이름은 ${NAME_MIN}~${NAME_MAX}자로 지어 주세요.` : null;
  const length = [...name.trim()].length;

  const next = async () => {
    setTouched(true);
    if (!isName(name) || busy) return;
    setBusy(true); setError(null);
    const result = await completeSignup(api, { ...draft, nickname: name }, () => update({ signedUp: true }));
    setBusy(false);
    if (result.ok) {
      update({ nickname: name.trim(), password: '' }); // 비밀번호는 더 들고 있지 않는다
      go('GuildJoin', undefined, { replace: true });
    } else {
      update({ nickname: name.trim() });
      setError(result);
    }
  };

  // 앞 단계로 돌아간다 (쌓인 화면에 없으면 새로 연다)
  const backTo = (to: 'Login' | 'AgeStep') => (router.canDismiss() ? router.dismissTo(ROUTES[to]) : go(to, undefined, { replace: true }));

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        {/* 시안 프레임: padding 56 20, 세로 flex gap 28 */}
        <View style={{ position: 'absolute', left: 20, right: 20, top: 56, gap: 28 }}>
          <View style={{ gap: 8 }}>
            <Txt accessibilityRole="header" face="display" size={24} style={{ lineHeight: 32 }}>프로필을 설정해 주십시오</Txt>
            <Txt size={14} color={colors.textSecondary} lh={1.5}>프로필 사진과 이름은 길드원에게 보입니다. 이 이름이 캐릭터 이름으로도 쓰입니다.</Txt>
          </View>

          {/* 프로필 사진 */}
          <View style={{ alignItems: 'center', gap: 10, paddingVertical: 12 }}>
            <View style={{ width: 112, height: 112 }}>
              <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
                <Icon d={ICON_B.user} size={44} color={colors.textDisabled} />
              </View>
              <Tap
                label="프로필 사진 고르기" onPress={() => setNotice('프로필 사진은 아직 고를 수 없어요.')}
                style={{ position: 'absolute', right: -2, bottom: -2, width: 40, height: 40, borderRadius: 999, borderWidth: 3, borderColor: '#000000', backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}
              >
                <Icon d={ICON_B.camera} size={18} color="#000000" />
              </Tap>
            </View>
            <Txt size={13} color={colors.textSecondary}>{notice ?? '사진은 나중에 바꿀 수 있습니다'}</Txt>
          </View>

          {/* 이름 */}
          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Txt size={13} color={colors.textSecondary}>이름</Txt>
              <Txt size={13} color={length > NAME_MAX ? DANGER : colors.textSecondary}>{length} / {NAME_MAX}</Txt>
            </View>
            <BoxInput
              accessibilityLabel="이름" value={name} onChangeText={setName} placeholder={`${NAME_MIN}~${NAME_MAX}자`} maxLength={NAME_MAX + 4}
              error={!!nameError} onSubmitEditing={next} returnKeyType="done"
            />
            <ErrorLine>{nameError}</ErrorLine>
          </View>

          {error && (
            <View style={{ gap: 8, alignItems: 'center' }}>
              <ErrorLine>{error.message}</ErrorLine>
              {error.backTo === 'signup' && <SecondaryButton label="이메일 다시 입력" onPress={() => backTo('Login')} />}
              {error.backTo === 'birth' && <SecondaryButton label="생년월일 다시 입력" onPress={() => backTo('AgeStep')} />}
            </View>
          )}
        </View>

        <BottomArea style={{ bottom: 4 }}>
          <PrimaryButton label="다음" onPress={next} loading={busy} />
          <QuietLink
            label="캐릭터 다시 고르기" disabled={busy}
            onPress={() => (router.canGoBack() ? router.back() : go('CharacterCreate', undefined, { replace: true }))}
          />
        </BottomArea>
      </Screen>
    </KeyboardAvoidingView>
  );
}

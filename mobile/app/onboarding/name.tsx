// 프로필 설정 (시안 'NameStep'). 이 이름이 닉네임이자 캐릭터 이름.
// '다음'에서 가입(API-001) → 로그인(API-002) → 캐릭터 생성(API-006)을 한 번에 한다 (src/onboarding/complete.ts).
// 프로필 사진: 앨범에서 고르면 가입이 끝날 때 이 기기에 저장해 홈 프로필에 보인다 (src/settings/profilePhoto.ts, 2026-12-06).
// TODO(API 없음): 사진을 저장하는 서버 API·DB 칸이 없음 — 생기면 여기서 업로드한다.
// 가입 정보(이메일·비밀번호·생년월일)는 비밀번호 때문에 기기에 저장하지 않고 메모리에만 둔다.
// 그래서 새로고침·앱 재시작으로 지워졌으면, 이름을 다 쓴 뒤 오류를 내지 않고 처음부터 회원가입부터 다시 하게 안내한다 (2026-12-02).
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { api } from '../../src/auth/session';
import { avatarImg } from '../../src/home/design';
import { completeSignup } from '../../src/onboarding/complete';
import { commitProfilePhoto, holdProfilePhoto } from '../../src/settings/profilePhoto';
import { useDraft } from '../../src/onboarding/draft';
import { NAME_MAX, NAME_MIN, isName } from '../../src/onboarding/rules';
import { BoxInput, DANGER, ErrorLine, ICON_B, SignupTopBar } from '../../src/onboarding/design';
import { BottomArea, Icon, Img, PrimaryButton, Screen, SecondaryButton, Tap, Txt, colors, useGo } from '../../src/ui/kit';
import { ROUTES } from '../../src/ui/routes';
import { snack } from '../../src/ui/snack';

export default function Name() {
  const router = useRouter();
  const go = useGo();
  const { draft, update, reset } = useDraft();
  const [photo, setPhoto] = useState<string | null>(null);
  // 가입 정보가 메모리에서 지워졌는지 (가입이 이미 끝났으면 비밀번호는 비워 두므로 제외)
  const lost = !draft.signedUp && (!draft.email || !draft.password || !draft.birthDate);
  const [name, setName] = useState(draft.nickname);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; backTo?: 'signup' | 'birth' } | null>(null);
  const nameError = touched && !isName(name) ? `이름은 ${NAME_MIN}~${NAME_MAX}자로 지어 주세요.` : null;
  const length = [...name.trim()].length;

  const pickPhoto = async () => {
    setNotice(null);
    try {
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.6, base64: Platform.OS === 'web' });
      if (!res.canceled && res.assets[0]) {
        setPhoto(res.assets[0].uri);
        holdProfilePhoto({ uri: res.assets[0].uri, base64: res.assets[0].base64 });
        setNotice('사진은 이 기기에만 저장돼요. 길드원에게 보이는 기능은 준비 중이에요.');
      }
    } catch {
      setNotice('사진을 불러오지 못했어요.');
    }
  };

  const restartSignup = () => { reset(); go('Login', undefined, { replace: true }); };

  const next = async () => {
    setTouched(true);
    if (!isName(name) || busy || lost) return;
    setBusy(true); setError(null);
    const result = await completeSignup(api, { ...draft, nickname: name }, () => update({ signedUp: true }));
    setBusy(false);
    if (result.ok) {
      await api.me().then((me) => commitProfilePhoto(me.id)).catch(() => undefined);
      update({ nickname: name.trim(), password: '' }); // 비밀번호는 더 들고 있지 않는다
      go('GuildJoin', { welcome: '1' }, { replace: true }); // 처음 가입: 다음 화면에서 컨페티
    } else {
      update({ nickname: name.trim() });
      // 이미 가입된 이메일이면 그 이메일을 채운 로그인 화면으로 보낸다 (2026-12-06 이시은 요청)
      if (result.backTo === 'signup') {
        snack('이미 가입된 이메일이에요. 로그인해 주세요', 'info');
        go('SignIn', { email: draft.email }, { replace: true });
        return;
      }
      setError(result);
    }
  };

  // 앞 단계로 돌아간다 (쌓인 화면에 없으면 새로 연다)
  const backTo = (to: 'Login' | 'AgeStep') => (router.canDismiss() ? router.dismissTo(ROUTES[to]) : go(to, undefined, { replace: true }));

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        {/* 온보딩 진행 막대 (4/4단계) */}
        <SignupTopBar step={4} fallback="CharacterCreate" />
        {/* 시안 프레임: 세로 flex gap 28. 진행 막대 아래(140)부터 */}
        <View style={{ position: 'absolute', left: 20, right: 20, top: 140, gap: 28 }}>
          <View style={{ gap: 8 }}>
            <Txt accessibilityRole="header" face="display" size={24} style={{ lineHeight: 32 }}>프로필을 설정해 주십시오</Txt>
            <Txt size={14} color={colors.textSecondary} lh={1.5}>프로필 사진과 이름은 길드원에게 보입니다. 이 이름이 캐릭터 이름으로도 쓰입니다.</Txt>
          </View>

          {/* 프로필 사진 */}
          <View style={{ alignItems: 'center', gap: 10, paddingVertical: 12 }}>
            <View style={{ width: 112, height: 112 }}>
              <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                {photo
                  ? <Image source={{ uri: photo }} style={{ width: '100%', height: '100%' }} accessibilityLabel="고른 프로필 사진" />
                  // 사진을 고르기 전에는 앞 단계에서 고른 캐릭터가 기본 프로필. 원 가운데에 전신이 오게 둔다 (2026-12-06)
                  : <Img src={avatarImg(draft.avatarId)} fit="contain" style={{ width: 92, height: 92 }} />}
              </View>
              <Tap
                label="프로필 사진 고르기" onPress={() => void pickPhoto()}
                style={{ position: 'absolute', right: -2, bottom: -2, width: 40, height: 40, borderRadius: 999, borderWidth: 3, borderColor: '#000000', backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}
              >
                <Icon d={ICON_B.pencil} size={18} color="#000000" />
              </Tap>
            </View>
            <Txt size={13} color={colors.textSecondary} align="center">{notice ?? (photo ? '사진은 나중에 바꿀 수 있습니다' : '고른 캐릭터가 기본 프로필이에요. 연필을 눌러 사진으로 바꿀 수 있어요')}</Txt>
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

          {lost && (
            <View style={{ gap: 10, alignItems: 'center', padding: 16, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }} accessibilityLiveRegion="polite">
              <Txt w={600} size={14} align="center">가입 정보가 지워졌어요</Txt>
              <Txt size={13} color={colors.textSecondary} align="center" lh={1.5}>
                화면을 새로고침하거나 앱을 다시 열면{'\n'}입력한 이메일·생년월일이 사라집니다.{'\n'}회원가입부터 다시 해 주세요.
              </Txt>
              <SecondaryButton label="회원가입부터 다시 하기" onPress={restartSignup} />
            </View>
          )}

          {error && (
            <View style={{ gap: 8, alignItems: 'center' }}>
              <ErrorLine>{error.message}</ErrorLine>
              {error.backTo === 'signup' && <SecondaryButton label="이메일 다시 입력" onPress={() => backTo('Login')} />}
              {error.backTo === 'birth' && <SecondaryButton label="생년월일 다시 입력" onPress={() => backTo('AgeStep')} />}
            </View>
          )}
        </View>

        <BottomArea>
          <PrimaryButton label="다음" onPress={next} loading={busy} disabled={lost} />
        </BottomArea>
      </Screen>
    </KeyboardAvoidingView>
  );
}

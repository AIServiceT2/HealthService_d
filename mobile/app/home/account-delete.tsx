// 회원탈퇴 (시안 없음, 2026-12-05 추가 요청). [추가] DELETE /me — 노션 명세에 없는 API (팀 확인 필요).
// 지워지는 것을 먼저 보여 주고, 비밀번호를 다시 받은 뒤 확인 팝업에서 한 번 더 묻는다.
// 성공하면 기기의 로그인 토큰을 지우고 시작 화면으로 보낸다.
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HttpError } from '../../src/api/http';
import { tokenStore } from '../../src/auth/session';
import { errorMessage } from '../../src/game/useLoad';
import { ErrorLine, LabeledInput } from '../../src/onboarding/design';
import { deleteAccount, goToStartAfterLogout } from '../../src/settings/store';
import { BackButton, ConfirmDialog, PrimaryButton, Txt, colors, radius } from '../../src/ui/kit';

const LOST = [
  '캐릭터와 레벨·경험치',
  '운동 기록, 전투 결과와 받은 아이템',
  '출석 기록과 앱 설정 (이 기기)',
];

export default function AccountDelete() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [password, setPassword] = useState('');
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = () => { if (password.length > 0) { setError(null); setAsk(true); } };

  const doDelete = async () => {
    if (busy) return;
    setBusy(true); setError(null);
    try {
      await deleteAccount(password);
      await tokenStore.clear();
      setAsk(false);
      goToStartAfterLogout(router);
    } catch (e) {
      setAsk(false);
      if (e instanceof HttpError && e.reason === 'PASSWORD_MISMATCH') setError('비밀번호가 맞지 않아요.');
      else if (e instanceof HttpError && e.reason === 'LEADER_MUST_DELEGATE') setError('길드장은 다른 길드원에게 길드장을 넘긴 뒤 탈퇴할 수 있어요.');
      else setError(errorMessage(e, '탈퇴하지 못했어요. 잠시 뒤 다시 시도해 주세요.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <BackButton fallback="Settings" />
      <Txt accessibilityRole="header" w={700} size={17} align="center" style={{ position: 'absolute', left: 80, right: 80, top: 60 }}>회원탈퇴</Txt>

      <ScrollView style={{ flex: 1, marginTop: 104 }} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 48, gap: 24 }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 8 }}>
          <Txt face="display" size={22}>정말 탈퇴하시겠습니까?</Txt>
          <Txt size={14} color={colors.textSecondary} lh={1.5}>탈퇴하면 아래 정보가 모두 지워지고 되돌릴 수 없습니다.</Txt>
        </View>

        <View style={{ borderRadius: radius.card, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 10 }}>
          {LOST.map((t) => (
            <View key={t} style={{ flexDirection: 'row', gap: 8 }}>
              <Txt size={14} color={colors.danger}>•</Txt>
              <Txt size={14} style={{ flex: 1 }}>{t}</Txt>
            </View>
          ))}
          <Txt size={12} color={colors.textTertiary} lh={1.5} style={{ marginTop: 4 }}>
            길드에 혼자 있는 길드장이면 길드도 함께 사라집니다. 다른 길드원이 있으면 길드장을 먼저 넘겨 주세요.
          </Txt>
        </View>

        <View style={{ gap: 8 }}>
          <LabeledInput
            label="비밀번호 확인" password value={password} onChangeText={(t) => { setPassword(t); setError(null); }}
            placeholder="지금 쓰는 비밀번호" autoCapitalize="none" autoComplete="current-password" textContentType="password"
            onSubmitEditing={open}
          />
          <ErrorLine>{error}</ErrorLine>
        </View>

        <PrimaryButton label="탈퇴하기" onPress={open} disabled={password.length === 0} style={{ alignSelf: 'center' }} />
      </ScrollView>

      <ConfirmDialog
        visible={ask} title="탈퇴하면 되돌릴 수 없어요" message="계정과 모든 기록이 지금 바로 지워집니다."
        confirmLabel="탈퇴" onConfirm={() => void doDelete()} onCancel={() => { if (!busy) setAsk(false); }} busy={busy}
      />
    </KeyboardAvoidingView>
  );
}

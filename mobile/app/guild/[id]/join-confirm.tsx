// 길드 가입 확인 (시안 'GuildJoinConfirm'). 투명 팝업이라 뒤의 길드 상세가 그대로 보이고, 여기서는 어둡게 + 바텀시트만 그린다.
// 가입: POST /guilds/{id}/members/me (추천 길드 가입, src/api/account.ts joinGuild).
// 2026-11-24 팀 결정으로 길드장 확인 요청 기능이 빠져, 시안 안내 문구('길드장에게 확인 요청')를 가입 완료 화면 문구로 바꿨다.
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { HttpError } from '../../../src/api/http';
import { api } from '../../../src/auth/session';
import { errorMessage } from '../../../src/game/useLoad';
import { Icon, Scrim, Tap, Txt, colors, radius, useGo, PopIn, Spinner } from '../../../src/ui/kit';
import { DICON } from '../../../src/guild/design';

export default function GuildJoinConfirm() {
  const router = useRouter();
  const go = useGo();
  const { id, name, count } = useLocalSearchParams<{ id: string; name?: string; count?: string }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => (router.canGoBack() ? router.back() : go('GuildDetail', { id }, { replace: true }));
  const join = async () => {
    if (busy) return;
    setBusy(true); setError(null);
    try {
      await api.joinGuild(id);
      go('GuildJoinDone', { id, ...(name ? { name } : null) }, { replace: true });
    } catch (e) {
      if (e instanceof HttpError && e.status === 409) setError('이미 길드에 소속돼 있어요. 길드는 하나만 가입할 수 있어요.');
      else if (e instanceof HttpError && e.status === 404) setError('길드를 찾을 수 없어요.');
      else setError(errorMessage(e, '길드에 가입하지 못했어요.'));
    } finally {
      setBusy(false);
    }
  };

  // 표의 줄. 인원은 추천 길드 목록 값. TODO(API 없음): 가입 전에 볼 수 있는 길드 분야·최대 인원·길드장 닉네임 → '—'
  const rows: [string, string][] = [
    ['분야', '—'],
    ['길드원', `${count ?? '—'}명`],
    ['길드장', '—'],
  ];

  return (
    <View style={{ flex: 1 }}>
      <Scrim />
      <Pressable accessibilityLabel="닫기" onPress={close} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />

      {/* 바텀시트 */}
      <PopIn kind="sheet"
        accessibilityViewIsModal
        accessibilityLabel="길드 가입 확인"
        style={{
          position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 12, paddingHorizontal: 20, paddingBottom: 48,
          borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
        }}
      >
        <View style={{ alignSelf: 'center', width: 40, height: 4, marginBottom: 20, borderRadius: 999, backgroundColor: colors.borderStrong }} />
        <Txt w={700} size={20} align="center" accessibilityRole="header">
          <Txt w={700} size={20} color={colors.accent}>{name ?? '이 길드'}</Txt>에 가입하시겠습니까?
        </Txt>
        <View style={{ marginTop: 18, paddingVertical: 4, paddingHorizontal: 16, borderRadius: 14, backgroundColor: colors.surface2 }}>
          {rows.map(([k, v]) => (
            <View key={k} style={{ height: 40, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Txt size={14} color={colors.textSecondary}>{k}</Txt>
              <Txt w={600} size={14}>{v}</Txt>
            </View>
          ))}
        </View>
        <View style={{ marginTop: 14, flexDirection: 'row', gap: 8 }}>
          <View style={{ width: 14.4, height: 18, justifyContent: 'center' }}>
            <Icon d={DICON.info} size={14.4} color={colors.textSecondary} />
          </View>
          <Txt size={13} color={colors.textSecondary} style={{ flex: 1, lineHeight: 19.5 }}>
            가입하면 길드원과 함께 주간 보스를 공략하고 출석 레이스에 참여할 수 있습니다.
          </Txt>
        </View>
        {error && (
          <Txt size={13} color={colors.warning} accessibilityLiveRegion="polite" style={{ marginTop: 12, lineHeight: 19.5 }}>{error}</Txt>
        )}
        <View style={{ marginTop: 24, flexDirection: 'row', gap: 10 }}>
          <Tap onPress={close} label="취소" style={{ flex: 1, height: 48, borderRadius: 999, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' }}>
            <Txt w={700} size={15}>취소</Txt>
          </Tap>
          <Tap onPress={join} label="가입하기" disabled={busy}
            style={{ flex: 1, height: 48, borderRadius: 999, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', opacity: busy ? 0.5 : 1 }}>
            {busy ? <Spinner size={18} color={colors.onAccent} track="rgba(0, 0, 0, 0.18)" /> : <Txt w={700} size={15} color={colors.onAccent}>가입하기</Txt>}
          </Tap>
        </View>
      </PopIn>
    </View>
  );
}

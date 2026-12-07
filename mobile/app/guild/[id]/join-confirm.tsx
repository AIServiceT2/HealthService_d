// 길드 가입 확인 (시안 'GuildJoinConfirm'). 투명 팝업이라 뒤의 길드 상세가 그대로 보이고, 여기서는 어둡게 + 가운데 팝업만 그린다 (2026-12-07 바텀시트 → 공통 팝업).
// 가입: POST /guilds/{id}/members/me (추천 길드 가입, src/api/account.ts joinGuild).
// 2026-11-24 팀 결정으로 길드장 확인 요청 기능이 빠져, 시안 안내 문구('길드장에게 확인 요청')를 가입 완료 화면 문구로 바꿨다.
import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { HttpError } from '../../../src/api/http';
import { api } from '../../../src/auth/session';
import { errorMessage } from '../../../src/game/useLoad';
import { Icon, Img, PopupCard, PopupLayer, Txt, colors, useGo } from '../../../src/ui/kit';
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
      if (e instanceof HttpError && e.status === 409) setError('이미 길드에 소속돼 있어요.\n길드는 하나만 가입할 수 있어요.'); // 문장 중간에서 끊기지 않게 문장마다 줄바꿈 (2026-12-07 이시은 요청)
      else if (e instanceof HttpError && e.status === 404) setError('길드를 찾을 수 없어요.');
      else setError(errorMessage(e, '길드에 가입하지 못했어요.'));
    } finally {
      setBusy(false);
    }
  };

  // 표의 줄. 인원은 추천 길드 목록 값. TODO(API 없음): 가입 전에 볼 수 있는 길드 분야·최대 인원·길드장 닉네임 → '—'
  const rows: [string, string][] = [
    ['분야', '—'],
    ['길드장', '—'],
  ];

  // 2026-12-07 이시은 요청: 팝업 모양 통일 (가운데 카드 + 위에 그림 + 연한 라임 '취소' / 라임 '가입하기'. src/ui/kit.tsx PopupCard)
  return (
    <View style={{ flex: 1 }}>
      <PopupLayer onDismiss={busy ? undefined : close}>
        <PopupCard
          art={<Img src="boss_reaper" style={{ width: 150, height: 146 }} />}
          eyebrow="길드 가입"
          title={name ?? '이 길드'}
          message={'가입하면 길드원과 함께 주간 보스를 공략하고\n출석 레이스에 참여할 수 있어요.'}
          info={<><Icon d={DICON.userAdd} size={18} color={colors.accent} /><Txt w={700} size={16}>길드원 {count ?? '—'}명</Txt></>}
          error={error}
          cancelLabel="취소" onCancel={close}
          confirmLabel="가입하기" onConfirm={() => void join()} busy={busy}
        >
          <View style={{ alignSelf: 'stretch', marginTop: 14, paddingVertical: 4, paddingHorizontal: 16, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
            {rows.map(([k, v]) => (
              <View key={k} style={{ height: 40, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Txt size={14} color={colors.textSecondary}>{k}</Txt>
                <Txt w={600} size={14}>{v}</Txt>
              </View>
            ))}
          </View>
        </PopupCard>
      </PopupLayer>
    </View>
  );
}

// 길드 가입 (시안 'GuildJoin'). 초대 코드(API-013) 또는 추천 길드([추가] API) 중 하나로 가입. 건너뛸 수 있다.
// 가입·건너뛰기 뒤에는 홈으로 간다. 출석 알림 팝업은 홈에 들어올 때 하루 한 번 뜬다 (src/attendance/useAttendancePrompt.ts).
// 홈의 '길드 가입' 링크에서도 이 화면을 연다 (이미 로그인한 계정).
// 2026-12-06: 처음 회원가입을 마치고 들어오면(welcome=1) 컨페티를 띄우고 축하 스낵바를 보여 준다.
import { useCallback, useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { RecommendedGuild } from '../../src/api/account';
import { HttpError } from '../../src/api/http';
import { api } from '../../src/auth/session';
import { useDraft } from '../../src/onboarding/draft';
import { isInviteCode, normalizeInviteCode } from '../../src/onboarding/rules';
import { BoxInput, ErrorLine, QuietLink } from '../../src/onboarding/design';
import { BottomArea, PrimaryButton, Screen, SecondaryButton, Spinner, Txt, colors, useGo } from '../../src/ui/kit';
import { Confetti } from '../../src/ui/interaction';
import { snack } from '../../src/ui/snack';

// 추천 길드 카드. 고르면 2px 라임 테두리
function GuildCard({ guild, selected, onPress }: { guild: RecommendedGuild; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio" accessibilityState={{ checked: selected }} accessibilityLabel={`${guild.name}, 길드원 ${guild.memberCount}명`}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 14, backgroundColor: colors.surface,
        borderWidth: selected ? 2 : 1, borderColor: selected ? colors.accent : colors.surface2, opacity: pressed ? 0.7 : 1,
      })}
    >
      <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: colors.surface2, flexShrink: 0 }} />
      <View style={{ gap: 4, flexGrow: 1, flexShrink: 1 }}>
        <Txt w={600} size={16}>{guild.name}</Txt>
        <Txt size={13} color={colors.textSecondary}>길드원 {guild.memberCount}명</Txt>
      </View>
    </Pressable>
  );
}

export default function Guild() {
  const router = useRouter();
  const go = useGo();
  const { reset } = useDraft();
  const { welcome } = useLocalSearchParams<{ welcome?: string }>();
  useEffect(() => { if (welcome === '1') snack('가입을 축하해요! 전운시에 오신 걸 환영해요', 'success'); }, [welcome]);
  const [code, setCode] = useState('');
  const [guilds, setGuilds] = useState<RecommendedGuild[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(null); setGuilds(null);
    try { setGuilds(await api.recommendedGuilds()); } catch (e) { setLoadError(e instanceof Error ? e.message : '추천 길드를 불러오지 못했어요.'); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  // 가입 단계에서 모은 값은 지우고 홈으로 (뒤로가기로 가입 단계에 돌아오지 않게)
  const finish = () => {
    reset();
    if (router.canDismiss()) router.dismissAll();
    go('Home', undefined, { replace: true });
  };
  const usingCode = code.trim().length > 0;
  const codeError = usingCode && !isInviteCode(code) ? '초대 코드는 영문·숫자 6자예요.' : null;

  const join = async () => {
    if (busy || (usingCode ? codeError : !selected)) return;
    setBusy(true); setError(null);
    try {
      if (usingCode) await api.joinGuildByCode(normalizeInviteCode(code));
      else await api.joinGuild(selected!);
      finish();
    } catch (e) {
      if (e instanceof HttpError && e.status === 404) setError(usingCode ? '초대 코드를 찾을 수 없어요. 길드장에게 다시 확인해 주세요.' : '길드를 찾을 수 없어요. 목록을 새로 불러와 주세요.');
      else setError(e instanceof Error ? e.message : '길드에 가입하지 못했어요.');
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        {/* 시안 프레임: padding 56 20, 세로 flex gap 24 */}
        <View style={{ position: 'absolute', left: 20, right: 20, top: 56, gap: 24 }}>
          <View style={{ gap: 8 }}>
            <Txt accessibilityRole="header" face="display" size={24} style={{ lineHeight: 32 }}>함께할 길드를 골라요</Txt>
            <Txt size={14} color={colors.textSecondary} lh={1.5}>길드원과 함께 운동하고 주간 보스를 공략합니다.</Txt>
          </View>
          <View style={{ gap: 8 }}>
            <Txt size={13} color={colors.textSecondary}>초대 코드</Txt>
            <BoxInput
              accessibilityLabel="초대 코드" placeholder="길드장에게 받은 코드" value={code}
              onChangeText={(v) => { setCode(v); if (v) setSelected(null); }}
              autoCapitalize="characters" autoCorrect={false} maxLength={8} error={!!codeError}
            />
            <ErrorLine>{codeError}</ErrorLine>
          </View>
          <Txt size={13} color={colors.textSecondary}>추천 길드</Txt>
          <View accessibilityRole="radiogroup" accessibilityLabel="추천 길드" style={{ gap: 10 }}>
            {guilds === null && !loadError && <View style={{ alignItems: 'center' }}><Spinner /></View>}
            {loadError && (
              <View style={{ gap: 8, alignItems: 'center' }}>
                <ErrorLine>{loadError}</ErrorLine>
                <SecondaryButton label="다시 불러오기" onPress={load} />
              </View>
            )}
            {guilds?.length === 0 && (
              <Txt size={14} color={colors.textSecondary} lh={1.5}>아직 추천할 길드가 없어요. 초대 코드로 가입하거나 나중에 할 수 있어요.</Txt>
            )}
            {guilds?.map((g) => (
              <GuildCard
                key={g.guildId} guild={g} selected={selected === g.guildId}
                onPress={() => { setSelected(selected === g.guildId ? null : g.guildId); setCode(''); }}
              />
            ))}
          </View>
          <ErrorLine>{error}</ErrorLine>
        </View>

        <BottomArea style={{ bottom: 4 }}>
          <PrimaryButton label="가입하고 시작" onPress={join} loading={busy} disabled={usingCode ? !!codeError : !selected} />
          <QuietLink label="나중에 하겠습니다" underline onPress={finish} disabled={busy} />
        </BottomArea>
        {/* 처음 가입 축하 컨페티 (누르기를 막지 않음) */}
        {welcome === '1' && <Confetti />}
      </Screen>
    </KeyboardAvoidingView>
  );
}

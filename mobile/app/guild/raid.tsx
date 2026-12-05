// 주간 레이드 · 기여 순위 (시안 'GuildRaid'). 보스 체력·기간·길드 총 피해는 API-046(내 길드의 주간 보스)에서 읽는다.
// 보스 이름·참여 길드원 수·길드원별 기여 순위는 API가 없어 빈 상태('—')로 둔다 (TODO(API 없음) 표시).
// 불러오는 중이거나 실패해도 화면은 시안대로 그리고 값만 '—'로 남긴다.
import { View } from 'react-native';
import { BackButton, BottomArea, Img, PrimaryButton, Screen, Tap, Txt, colors } from '../../src/ui/kit';
import { Bar, Glow, RankRow, bossDaysLeft, bossHpPct, bossPeriod } from '../../src/guild/design';
import { useMyGuild } from '../../src/guild/useMyGuild';

// 시상대 (2위·1위·3위 순서로 왼쪽부터). TODO(API 없음): 이번 주 길드원별 피해 순위 — 닉네임·피해는 '—'
const PODIUM = [
  { left: 5, avatar: 46, fill: '#636366', ring: colors.borderStrong, base: 40, baseBg: colors.surface, rank: '2', rankColor: '#FFFFFF' },
  { left: 125, avatar: 56, fill: '#8E8E93', ring: colors.accent, base: 62, baseBg: colors.accentTint, rank: '1', rankColor: colors.accent },
  { left: 245, avatar: 46, fill: '#AEAEB2', ring: colors.borderStrong, base: 28, baseBg: colors.surface, rank: '3', rankColor: '#FFFFFF' },
];

export default function GuildRaid() {
  const { data } = useMyGuild();
  const boss = data?.boss ?? null;
  const memberCount = data?.guild?.memberCount;

  return (
    <Screen>
      {/* 상단 바 */}
      <BackButton fallback="GuildHome" />
      <Tap to="GuildRaidSuccess" style={{ position: 'absolute', right: 12, top: 48, height: 44, paddingHorizontal: 8, justifyContent: 'center' }}>
        <Txt size={13} color={colors.textSecondary}>지난 결과</Txt>
      </Tap>
      <Txt w={700} size={17} align="center" accessibilityRole="header" style={{ position: 'absolute', left: 72, right: 72, top: 60 }}>주간 레이드</Txt>

      {/* 보스 */}
      <Glow id="raidGlow" size={240} alpha={0.2} style={{ left: 75, top: 96 }} />
      <Img src="boss_attack" style={{ position: 'absolute', left: 105, top: 100, width: 180, height: 180 }} />
      <View style={{ position: 'absolute', left: 20, right: 20, top: 288, alignItems: 'center', gap: 6 }}>
        <Txt face="display" size={20}>{boss?.status === 'DEFEATED' ? '처치 완료' : '주간 보스'}</Txt>{/* TODO(API 없음): 보스 이름 */}
        <View style={{ height: 26, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, justifyContent: 'center' }}>
          <Txt size={13} style={{ lineHeight: 26 }}>
            {boss ? bossPeriod(boss) : '—'} · <Txt w={700} size={13} color={colors.accent}>{boss ? bossDaysLeft(boss) : '—'}일 남음</Txt>
          </Txt>
        </View>
      </View>

      {/* 남은 체력 */}
      <View style={{ position: 'absolute', left: 20, right: 20, top: 362, gap: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Txt size={13} color={colors.textSecondary}>남은 체력</Txt>
          <Txt w={700} size={13}>{boss ? `${boss.hp.toLocaleString()} / ${boss.hpMax.toLocaleString()}` : '— / —'}</Txt>
        </View>
        <Bar pct={boss ? bossHpPct(boss) : 0} height={12} />
      </View>

      {/* 요약 2칸 (TODO(API 없음): 이번 주 참여한 길드원 수 → '—') */}
      <View style={{ position: 'absolute', left: 20, right: 20, top: 420, flexDirection: 'row', gap: 10 }}>
        {[['길드 총 피해', boss ? boss.guildTotalDamage.toLocaleString() : '—'], ['참여한 길드원', `— / ${memberCount ?? '—'}명`]].map(([k, v]) => (
          <View key={k} style={{ flex: 1, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 4 }}>
            <Txt size={13} color={colors.textSecondary}>{k}</Txt>
            <Txt face="display" size={18}>{v}</Txt>
          </View>
        ))}
      </View>

      {/* 기여 순위 시상대 */}
      <Txt w={700} size={17} accessibilityRole="header" style={{ position: 'absolute', left: 20, top: 506 }}>기여 순위</Txt>
      <Txt size={13} color={colors.textSecondary} style={{ position: 'absolute', right: 20, top: 509 }}>순위 기록이 아직 없어요</Txt>
      <View style={{ position: 'absolute', left: 20, right: 20, top: 536, height: 148 }}>
        {PODIUM.map((p) => (
          <View key={p.rank} style={{ position: 'absolute', left: p.left, bottom: 0, width: 100, alignItems: 'center', gap: 6 }}>
            <View style={{ width: p.avatar, height: p.avatar, borderRadius: 999, backgroundColor: p.fill }}>
              {/* 시안 box-shadow 0 0 0 3px 테두리 고리 */}
              <View style={{ position: 'absolute', left: -3, top: -3, right: -3, bottom: -3, borderRadius: 999, borderWidth: 3, borderColor: p.ring }} />
            </View>
            <Txt w={700} size={13} color={colors.textSecondary}>—</Txt>
            <Txt size={13} color={colors.textSecondary}>—</Txt>
            <View style={{ width: '100%', height: p.base, borderTopLeftRadius: 12, borderTopRightRadius: 12, backgroundColor: p.baseBg, borderWidth: 1, borderBottomWidth: 0, borderColor: p.ring, alignItems: 'center', paddingTop: 8 }}>
              <Txt face="display" size={20} color={p.rankColor}>{p.rank}</Txt>
            </View>
          </View>
        ))}
      </View>

      {/* 내 순위 */}
      <View style={{ position: 'absolute', left: 20, right: 20, top: 692 }}>
        {/* TODO(API 없음): 내 이번 주 순위·피해 */}
        <RankRow rank="—" avatar={colors.accent} name="나" pct={0} rankColor={colors.textSecondary} bg={colors.accentTint} outline={colors.accent} />
      </View>

      <BottomArea>
        <PrimaryButton label="운동해서 공격하기" to="WorkoutSelectCard" />
      </BottomArea>
    </Screen>
  );
}

// 주간 레이드 · 기여 순위 (시안 'GuildRaid'). 보스 체력·기간·길드 총 피해는 API-046(내 길드의 주간 보스)에서 읽는다.
// 보스 이름·참여 길드원 수·길드원별 기여 순위는 API가 없어 빈 상태('—')로 둔다 (TODO(API 없음) 표시).
// 불러오는 중이거나 실패해도 화면은 시안대로 그리고 값만 '—'로 남긴다.
import { View } from 'react-native';
import { BackButton, BottomArea, Icon, Img, PrimaryButton, Screen, Tap, Txt, colors } from '../../src/ui/kit';
import { Bar, Glow, bossDaysLeft, bossHpPct, bossPeriod } from '../../src/guild/design';
import { useMyGuild } from '../../src/guild/useMyGuild';

// 시상대 (2위·1위·3위 순서로 왼쪽부터). TODO(API 없음): 이번 주 길드원별 피해 순위 — 닉네임·피해는 '—'
const PODIUM = [
  { x: 20, top: 66, star: 24, starColor: '#D1D1D6', avatar: 52, fill: '#636366', ring: colors.borderStrong, rank: '2' },
  { x: 50, top: 54, star: 30, starColor: colors.accent, avatar: 64, fill: '#8E8E93', ring: colors.accent, rank: '1' },
  { x: 80, top: 66, star: 24, starColor: '#D1D1D6', avatar: 52, fill: '#AEAEB2', ring: colors.borderStrong, rank: '3' },
];
const STAR = 'M10.92 2.868a1.25 1.25 0 0 1 2.16 0l2.795 4.798 5.428 1.176a1.25 1.25 0 0 1 .667 2.054l-3.7 4.141.56 5.525a1.25 1.25 0 0 1-1.748 1.27L12 19.592l-5.082 2.24a1.25 1.25 0 0 1-1.748-1.27l.56-5.525-3.7-4.14a1.25 1.25 0 0 1 .667-2.055l5.428-1.176z'; // MingCute star_fill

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
      <Img src="boss_reaper" style={{ position: 'absolute', left: 105, top: 100, width: 180, height: 180 }} />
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

      {/* 기여 순위 카드 (2026-12-06, 참고 이미지 2: 둥근 카드 안 시상대 + 별 순위 배지) */}
      <View style={{ position: 'absolute', left: 20, right: 20, top: 498, height: 188, borderRadius: 28, backgroundColor: '#1C1C1E', borderWidth: 1, borderColor: colors.border, overflow: 'hidden' }}>
        <Txt w={700} size={18} align="center" accessibilityRole="header" style={{ position: 'absolute', left: 0, right: 0, top: 14 }}>기여 순위</Txt>
        <Txt size={12} color={colors.textSecondary} align="center" style={{ position: 'absolute', left: 0, right: 0, top: 38 }}>순위 기록이 아직 없어요</Txt>
        {PODIUM.map((p) => (
          <View key={p.rank} style={{ position: 'absolute', left: `${p.x}%`, top: p.top, width: 100, marginLeft: -50, alignItems: 'center' }}>
            {/* 별 순위 배지 */}
            <View style={{ width: p.star, height: p.star, alignItems: 'center', justifyContent: 'center', marginBottom: 2 }}>
              <Icon d={STAR} size={p.star} color={p.starColor} />
              <Txt w={700} size={p.rank === '1' ? 13 : 11} color="#000000" style={{ position: 'absolute', top: p.star * 0.32 }}>{p.rank}</Txt>
            </View>
            <View style={{ width: p.avatar, height: p.avatar, borderRadius: 999, backgroundColor: p.fill, borderWidth: 3, borderColor: p.ring }} />
            <Txt w={600} size={12} color={colors.textSecondary} style={{ marginTop: 6 }}>—</Txt>
            <Txt w={700} size={12} color={colors.accent}>— 피해</Txt>
          </View>
        ))}
      </View>

      {/* 내 순위 (흰 알약) */}
      {/* TODO(API 없음): 내 이번 주 순위·피해 */}
      <View accessible accessibilityLabel="내 이번 주 순위, 기록 없음" style={{ position: 'absolute', left: 20, right: 20, top: 698, height: 46, paddingHorizontal: 20, borderRadius: 999, backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Txt w={600} size={14} color="#000000">내 이번 주 순위</Txt>
        <Txt w={700} size={14} color="#000000">—</Txt>
      </View>

      <BottomArea>
        <PrimaryButton label="운동해서 공격하기" to="WorkoutSelectCard" />
      </BottomArea>
    </Screen>
  );
}

// 홈 (시안 design 2/screens/Home.html · 02 홈). F-01·F-02·F-06 / US-01·05
// 데이터: 내 계정(API-005)·캐릭터(API-007)·내 제출 목록(API-029), 길드가 있으면 길드 정보(API-010)·주간 보스(API-046).
// 길드 정보·보스는 실패해도 홈 전체를 막지 않는다.
// 2026-11-24 팀 결정으로 사람 확인 기능(받은 확인 요청)은 없앴다.
// 2026-12-07: 이시은 요청(참고 이미지: 어두운 골프 클럽 앱)으로 배치를 바꿈 — 햄버거·검색 / 인사 / 큰 카드(전투 결과·보스) / 옆으로 넘기는 내 운동 기록.
// 2026-12-07 이시은 요청(참고 이미지 'Popular Golf Clubs Near You'): 보스 카드 아래에 '함께할 길드' 카드를 옆으로 넘겨 보여 준다.
// 내 길드가 있으면 맨 앞, 그 뒤에 추천 길드(/guilds/recommended). 길드 대표 사진은 프로필에 사진이 있을 때만 받는다(없으면 404가 찍혀서).
// 길드는 하단 바가 아니라 내 정보(마이페이지)·이 카드에서 들어간다.
// 당겨서 새로고침할 때만 새로고침 표시를 띄운다.
// 2026-12-07 이시은 요청(참고 이미지 다시): 프로필 사진은 인사 왼쪽, 검색창은 큰 카드 바로 위, 길드 카드는 더 넓게 + 길드원 프로필 겹쳐 보이기.
// 길드원 목록(API-011)은 그 길드 소속원만 볼 수 있어서, 내 길드만 실제 길드원 사진이 나오고 다른 길드는 빈 사람 모양 동그라미로 둔다.
import { useAttendancePrompt } from '../../src/attendance/useAttendancePrompt';
import { useCallback, useRef, useState, type ReactNode } from 'react';
import { Image, RefreshControl, ScrollView, View, useWindowDimensions } from 'react-native';
import { useFocusEffect } from 'expo-router';
import type { GuildBoss } from '../../src/api/game';
import { api, game } from '../../src/auth/session';
import { capExceeded, exerciseName, skillName, statusCopy } from '../../src/game/rules';
import { useLoad } from '../../src/game/useLoad';
import { partialTracker } from '../../src/game/partial';
import { useGuildBookmarks } from '../../src/guild/bookmarks';
import { fieldsText, profileApi } from '../../src/profile/api';
import { snack } from '../../src/ui/snack';
import { TAB_SPACE, TabBar } from '../../src/ui/TabBar';
import { home, type Guild, type GuildMember } from '../../src/home/api';
import { AvatarStack } from '../../src/guild/design';
import { ProfileAvatar } from '../../src/home/ProfileAvatar';
import { MENU, SEARCH, TONE_COLOR, USERS, abs, kstShort } from '../../src/home/design';
import { ErrorState, FRAME, Gradient, Img, PartialNotice, Icon, Loading, Tap, Txt, colors, useGo } from '../../src/ui/kit';
import type { ScreenName } from '../../src/ui/routes';

export default function Home() {
  const go = useGo();
  useAttendancePrompt(); // 하루 한 번 출석 팝업 (2026-12-02)
  const { height } = useWindowDimensions();
  const { data, error, errorKind, loading, reload } = useLoad(async () => {
    const [me, character, list] = await Promise.all([api.me(), game.myCharacter(), game.mySubmissions(10)]);
    // 길드 정보·보스는 실패해도 홈 전체를 막지 않는다 (실패하면 '일부만 불러옴' 띠)
    const t = partialTracker();
    let guild: Guild | null = null;
    let boss: GuildBoss | null = null;
    let recommended: { guildId: string; name: string; memberCount: number }[] | null;
    if (me.guildId) {
      [guild, boss, recommended] = await Promise.all([t.soft(home.guild(me.guildId)), t.soft(game.guildBoss(me.guildId)), api.recommendedGuilds().catch(() => null)]);
    } else {
      recommended = await api.recommendedGuilds().catch(() => null);
    }
    // 길드 카드: 내 길드 → 추천 길드 (중복 빼고 최대 8개). 분야·사진은 카드마다 프로필을 물어본다(실패해도 카드는 그림)
    const base = [
      ...(guild ? [{ guildId: guild.id, name: guild.name, memberCount: guild.memberCount, mine: true }] : []),
      ...(recommended ?? []).filter((g) => g.guildId !== me.guildId).map((g) => ({ ...g, mine: false })),
    ].slice(0, 8);
    const guilds: GuildCardData[] = await Promise.all(base.map(async (g) => {
      const profile = await profileApi.guildProfile(g.guildId).catch(() => null);
      const image = profile?.hasImage ? await profileApi.guildImage(g.guildId).catch(() => null) : null;
      // 길드원 사진: 내 길드만 (다른 길드는 목록을 볼 권한이 없음)
      const members = g.mine ? await home.members(g.guildId, 4).then((p) => p.items).catch(() => null) : null;
      return { ...g, fields: fieldsText(profile?.fields), image, members };
    }));
    return { me, character, submissions: list.items, guild, boss, guilds, guildsFailed: recommended === null, partial: t.partial };
  }, [], { key: 'home' });

  // 다른 화면에서 돌아오면 최신 상태로 (제출·취소·지급 결과 반영). 처음 포커스는 useLoad가 이미 불러오므로 건너뛴다
  const firstFocus = useRef(true);
  useFocusEffect(useCallback(() => {
    if (firstFocus.current) { firstFocus.current = false; return; }
    void reload();
  }, [reload]));
  // 새로고침 표시는 사용자가 당겼을 때만
  const [pulling, setPulling] = useState(false);
  const onPull = async () => { setPulling(true); try { await reload(); } finally { setPulling(false); } };
  const bookmarks = useGuildBookmarks();
  const toggleSave = async (id: string) => {
    const on = await bookmarks.toggle(id);
    snack(on ? '길드를 저장했어요' : '저장을 취소했어요', on ? 'success' : 'info');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentContainerStyle={{ minHeight: Math.max(height, FRAME.height), paddingTop: 50, paddingBottom: 140, gap: 24 }}
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={() => void onPull()} tintColor={colors.accent} />}
        showsVerticalScrollIndicator={false}
      >
        {/* 햄버거(메뉴 열기)는 원래 자리(왼쪽 위 left 12, top 50) */}
        <View style={{ height: 44, paddingLeft: 12, flexDirection: 'row', alignItems: 'center' }}>
          <Tap to="HomeMenu" label="메뉴 열기" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Icon d={MENU} size={24} color={colors.text} />
          </Tap>
        </View>

        {/* 왼쪽 프로필 사진(→ 마이페이지) + 인사·소속 길드 */}
        {/* 햄버거 줄과 가깝게(간격 24 → 8), 프로필 사진과 인사 사이도 좁게 (2026-12-07 이시은 요청) */}
        <View style={{ marginTop: -16, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52 }}>
          {data && (
            <Tap to="MyPage" label="마이페이지">
              <ProfileAvatar userId={data.me.id} avatarId={data.character.avatarId} size={48} />
            </Tap>
          )}
          <View style={{ flex: 1, gap: 4 }}>
            {data ? (
              <>
                <Txt face="display" size={24} numberOfLines={1} accessibilityRole="header">안녕하세요, {data.me.nickname} 👋</Txt>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Icon d={USERS} size={14} color={colors.accent} />
                  <Txt size={13} color={colors.textSecondary} numberOfLines={1}>{data.guild ? data.guild.name : data.me.guildId ? '내 길드' : '소속 길드 없음'}</Txt>
                </View>
              </>
            ) : <View style={{ width: 200, height: 28, borderRadius: 8, backgroundColor: colors.surface }} />}
          </View>
        </View>

        {!data && (
          <View style={{ height: 420 }}>
            {loading ? <Loading /> : <ErrorState message={error ?? '기록을 불러오지 못했어요'} kind={errorKind} onRetry={reload} />}
          </View>
        )}

        {data && (
          <>
            {/* 운동 검색 — 큰 카드 바로 위 (참고 이미지 'Search Golf Clubs') */}
            <View style={{ paddingHorizontal: 20, marginBottom: -8 }}>
              <Tap to="ExerciseSearch" label="운동 검색" pressScale={0.98} style={{ height: 52, paddingHorizontal: 18, borderRadius: 999, backgroundColor: FILL, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Icon d={SEARCH} size={22} color={colors.accent} />
                <Txt size={15} color={colors.textTertiary}>운동 검색</Txt>
              </Tap>
            </View>

            {/* 큰 카드: 전투 결과 도착 / 이번 주 보스 / 오늘의 운동 */}
            <View style={{ paddingHorizontal: 20 }}>
              <HeroCard submissions={data.submissions} boss={data.boss} />
            </View>

            {/* 함께할 길드 — 옆으로 넘기는 카드 (참고 이미지 'Popular Golf Clubs Near You', 2026-12-07 이시은 요청) */}
            <View style={{ gap: 14 }}>
              <View style={{ paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Txt w={700} size={18} accessibilityRole="header">함께할 <Txt w={700} size={18} color={colors.accent}>길드</Txt></Txt>
                <Tap to={data.me.guildId ? 'GuildHome' : 'GuildJoin'} label="길드 전체 보기" style={{ minHeight: 44, justifyContent: 'center', paddingLeft: 12 }}>
                  <Txt w={600} size={14} color={colors.accent}>전체 보기</Txt>
                </Tap>
              </View>
              {data.guilds.length === 0 ? (
                <View style={{ marginHorizontal: 20, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, padding: 20, alignItems: 'center', gap: 4 }}>
                  <Txt size={14}>{data.guildsFailed ? '길드 목록을 불러오지 못했어요' : '아직 보여 줄 길드가 없어요'}</Txt>
                  <Txt size={13} color={colors.textSecondary}>{data.guildsFailed ? '아래로 당겨 다시 불러오세요.' : '초대 코드로 길드에 가입할 수 있어요.'}</Txt>
                </View>
              ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
                  {data.guilds.map((g) => (
                    <GuildCard key={g.guildId} guild={g} saved={bookmarks.has(g.guildId)}
                      onPress={() => go('GuildDetail', { id: g.guildId, name: g.name, count: String(g.memberCount) })}
                      onSave={() => void toggleSave(g.guildId)} />
                  ))}
                </ScrollView>
              )}
            </View>

            {/* 내 운동 기록 — 옆으로 넘기는 카드 */}
            <View style={{ gap: 14 }}>
              <View style={{ paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Txt w={700} size={18} accessibilityRole="header">내 <Txt w={700} size={18} color={colors.accent}>운동 기록</Txt></Txt>
                <Tap to="WorkoutRecord" label="운동 기록 전체 보기" style={{ minHeight: 44, justifyContent: 'center', paddingLeft: 12 }}>
                  <Txt w={600} size={14} color={colors.accent}>전체 보기</Txt>
                </Tap>
              </View>
              {error && <Txt size={13} color={TONE_COLOR.danger} style={{ paddingHorizontal: 20 }}>최신 기록을 불러오지 못했어요. 아래로 당겨 다시 불러오세요.</Txt>}
              {data.submissions.length === 0 ? (
                <View style={{ marginHorizontal: 20, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, padding: 20, alignItems: 'center', gap: 4 }}>
                  <Txt size={14}>아직 운동 기록이 없어요</Txt>
                  <Txt size={13} color={colors.textSecondary}>아래 '운동' 탭에서 첫 기록을 남겨 보세요.</Txt>
                </View>
              ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
                  {data.submissions.slice(0, 10).map((x) => <RecordTile key={x.id} sub={x} onPress={() => go('Preview', { id: x.id })} />)}
                </ScrollView>
              )}
            </View>
          </>
        )}
      </ScrollView>

      {/* 일부만 불러옴: 길드·보스 조회가 실패했을 때 (2026-12-06) */}
      {data?.partial && <PartialNotice message="길드 정보를 일부 불러오지 못했어요" onRetry={() => void reload()} style={{ position: 'absolute', left: 16, right: 16, bottom: TAB_SPACE }} />}

      {/* 아래 내비게이션 바 (2026-12-06). '운동 시작' 고정 버튼은 바의 '운동' 탭으로 옮겼다 */}
      <TabBar active="home" guildId={data ? data.me.guildId : undefined} />
    </View>
  );
}

// ── 2026-12-07 이시은 요청(참고 이미지: 골프 클럽 앱 메인) 배치. 실제 사진 API가 없어 그림·그라데이션으로 대신한다 ──

/** 사진 자리: 어두운 초록 그라데이션 + (있으면) 그림 + 아래로 검게 */
function PhotoBox({ height, children, radius = 20 }: { height: number; children?: ReactNode; radius?: number }) {
  return (
    <View style={{ height, borderRadius: radius, overflow: 'hidden', backgroundColor: '#13240B' }}>
      <Gradient stops={[[0, '#2F5A16'], [0.6, '#16290C'], [1, '#0B1406']]} />
      {children}
    </View>
  );
}

/** 사진 위 검은 알약 칩 (참고 이미지 'Membership') */
function PhotoChip({ label }: { label: string }) {
  return (
    <View style={abs({ left: 14, top: 14, height: 28, paddingHorizontal: 12, borderRadius: 8, backgroundColor: 'rgba(0, 0, 0, 0.75)', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.12)', justifyContent: 'center' })}>
      <Txt w={600} size={12} color={colors.accent}>{label}</Txt>
    </View>
  );
}

type Sub = { id: string; status: string; exerciseCode: string; countedReps: number; reservedReps: number; startedAt: string };

/** 큰 카드. 가장 최근 지급 완료 건이 있으면 '전투 결과 도착'(아직 열어 봤는지는 서버에 없음 [제안]), 없으면 이번 주 보스 / 오늘의 운동 */
function HeroCard({ submissions, boss }: { submissions: Sub[]; boss: GuildBoss | null }) {
  const latest = submissions.find((x) => x.status === 'REWARDED');
  const over = latest ? capExceeded(latest) : false;
  const hero = latest
    ? { chip: '전투 결과 도착', title: over ? '일일 상한 초과' : `${skillName(latest.exerciseCode)} ×${latest.reservedReps}`, desc: `${exerciseName(latest.exerciseCode)} ${latest.countedReps}회가 전투가 됐어요. 눌러서 ${over ? '결과' : '리플레이'}를 보세요.`, to: (over ? 'ResultCard' : 'Replay') as ScreenName, params: { id: latest.id } }
    : boss
      ? { chip: '이번 주 보스', title: boss.status === 'DEFEATED' ? '보스 처치 완료!' : `남은 체력 ${Math.round((boss.hp / Math.max(1, boss.hpMax)) * 100)}%`, desc: `길드가 이번 주 ${boss.guildTotalDamage.toLocaleString()} 피해를 줬어요. 운동하고 함께 공격해요.`, to: 'WorkoutSelectCard' as ScreenName, params: undefined }
      : { chip: '오늘의 운동', title: '스쿼트로 첫 공격', desc: '카메라가 센 횟수만큼 내 캐릭터가 보스를 공격해요.', to: 'WorkoutSelectCard' as ScreenName, params: undefined };
  return (
    <Tap to={hero.to} params={hero.params} label={`${hero.chip}, ${hero.title}`} pressScale={0.98}>
      <PhotoBox height={210} radius={24}>
        <Img src="boss_reaper" style={abs({ right: -16, top: -6, width: 210, height: 205 })} />
        <Gradient stops={[[0.35, '#000000', 0], [1, '#000000', 0.92]]} />
        <PhotoChip label={hero.chip} />
        <View style={abs({ left: 16, right: 16, bottom: 16, gap: 6 })}>
          <Txt face="display" size={26} numberOfLines={1}>{hero.title}</Txt>
          <Txt size={13} lh={1.45} color={colors.textSecondary} numberOfLines={2}>{hero.desc}</Txt>
        </View>
      </PhotoBox>
    </Tap>
  );
}

type GuildCardData = { guildId: string; name: string; memberCount: number; mine: boolean; fields: string | null; image: string | null; members: GuildMember[] | null };

/** 길드 카드 한 장 (참고 이미지의 골프 클럽 카드). 사진이 없으면 초록 그라데이션 + 이름 첫 글자.
 *  하트(저장)는 카드 위에 따로 얹은 버튼이다 — 버튼 안에 버튼을 넣으면 웹에서 오류가 나서 형제로 둔다 */
function GuildCard({ guild: g, saved, onPress, onSave }: { guild: GuildCardData; saved: boolean; onPress: () => void; onSave: () => void }) {
  return (
    <View style={{ width: 290 }}>
      <Tap label={`${g.name}${g.mine ? ', 내 길드' : ''}, 길드원 ${g.memberCount}명${saved ? ', 저장한 길드' : ''}`} onPress={onPress} pressScale={0.97}
        style={{ padding: 8, borderRadius: 22, backgroundColor: FILL, gap: 10 }}>
        <PhotoBox height={170} radius={16}>
          {g.image
            ? <Image source={{ uri: g.image }} resizeMode="cover" style={abs({ left: 0, top: 0, right: 0, bottom: 0 })} />
            : (
              <View style={abs({ left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' })}>
                <Txt face="display" size={56} color={colors.accent}>{[...g.name.trim()][0] ?? '?'}</Txt>
              </View>
            )}
          {g.mine && (
            <View style={abs({ left: 8, top: 8, height: 26, paddingHorizontal: 10, borderRadius: 8, backgroundColor: 'rgba(0, 0, 0, 0.7)', justifyContent: 'center' })}>
              <Txt w={600} size={12} color={colors.accent}>내 길드</Txt>
            </View>
          )}
        </PhotoBox>
        <View style={{ paddingHorizontal: 6, paddingBottom: 6, gap: 4 }}>
          <Txt w={700} size={17} numberOfLines={1}>{g.name}</Txt>
          {/* 아래 줄: 분야 · 오른쪽에 길드원 프로필 겹쳐 보이기 + 인원 (참고 이미지 '100+ Members') */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Txt size={13} color={colors.textSecondary} numberOfLines={1} style={{ flex: 1 }}>{g.fields ?? '함께 주간 보스를 공략해요'}</Txt>
            <MemberFaces guild={g} />
          </View>
        </View>
      </Tap>
      <Tap label={saved ? `${g.name} 저장 취소` : `${g.name} 저장`} onPress={onSave} pressScale={0.9}
        style={abs({ right: 16, top: 16, width: 36, height: 36, borderRadius: 999, backgroundColor: saved ? colors.accent : 'rgba(0, 0, 0, 0.55)', alignItems: 'center', justifyContent: 'center' })}>
        <Icon d={saved ? HEART_FILL : HEART} size={18} color={saved ? colors.onAccent : colors.accent} />
      </Tap>
    </View>
  );
}

/** 길드원 프로필 겹쳐 보이기 (최대 3명) + 인원. 내 길드는 실제 길드원 사진, 다른 길드는 빈 사람 모양 */
function MemberFaces({ guild: g }: { guild: GuildCardData }) {
  const shown = Math.min(3, g.memberCount);
  if (shown === 0) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {g.members && g.members.length > 0
        ? <AvatarStack people={g.members.slice(0, 3)} size={26} overlap={9} border={colors.popup} />
        : (
          <View style={{ flexDirection: 'row' }}>
            {Array.from({ length: shown }, (_, i) => (
              <View key={i} style={{ width: 26, height: 26, borderRadius: 999, marginLeft: i === 0 ? 0 : -9, backgroundColor: colors.surface2, borderWidth: 2, borderColor: colors.popup, alignItems: 'center', justifyContent: 'center' }}>
                <Icon d={USERS} size={13} color={colors.textSecondary} />
              </View>
            ))}
          </View>
        )}
      <Txt w={600} size={12} color={colors.accent}>{g.memberCount}명</Txt>
    </View>
  );
}

/** 검색창·길드 카드: 테두리 없이 반투명 흰색으로 채움 (2026-12-07 이시은 요청) */
const FILL = 'rgba(255, 255, 255, 0.1)';

const HEART = 'M12 21s-7.5-4.6-9.6-9.2C.8 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.1 5.3 3 1.7-1.9 3.2-3 5.3-3 3.7 0 5.9 3.8 4.3 7.3C19.5 16.4 12 21 12 21Zm0-2.4c2.1-1.4 6.1-4.4 7.6-7.6 1-2.2-.3-4.5-2.3-4.5-1.4 0-2.5.8-4.2 2.9L12 10.7l-1.1-1.3C9.2 7.3 8.1 6.5 6.7 6.5c-2 0-3.3 2.3-2.3 4.5 1.5 3.2 5.5 6.2 7.6 7.6Z';
const HEART_FILL = 'M12 21s-7.5-4.6-9.6-9.2C.8 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.1 5.3 3 1.7-1.9 3.2-3 5.3-3 3.7 0 5.9 3.8 4.3 7.3C19.5 16.4 12 21 12 21Z';

/** 운동 기록 카드 한 장 (옆으로 넘김). 그림 자리에 운동 이름·횟수를 크게, 아래에 날짜·상태 */
function RecordTile({ sub: x, onPress }: { sub: Sub; onPress: () => void }) {
  const copy = statusCopy(x.status);
  const name = exerciseName(x.exerciseCode);
  return (
    <Tap label={`${name} ${x.countedReps}회, ${kstShort(x.startedAt)}, ${copy.chip}`} onPress={onPress} pressScale={0.97}
      style={{ width: 190, padding: 8, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 10 }}>
      <PhotoBox height={120} radius={16}>
        <View style={abs({ left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' })}>
          <Txt face="display" size={40} color={colors.accent}>{x.countedReps}</Txt>
          <Txt w={600} size={13} color={colors.textSecondary}>회</Txt>
        </View>
      </PhotoBox>
      <View style={{ paddingHorizontal: 6, paddingBottom: 6, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Txt w={700} size={16} numberOfLines={1} style={{ flex: 1 }}>{name}</Txt>
          <Txt w={600} size={12} color={TONE_COLOR[copy.tone]}>{copy.chip}</Txt>
        </View>
        <Txt size={13} color={colors.textSecondary} numberOfLines={1}>{kstShort(x.startedAt)}</Txt>
      </View>
    </Tap>
  );
}

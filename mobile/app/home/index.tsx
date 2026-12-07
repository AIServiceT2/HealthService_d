// 홈 (시안 design 2/screens/Home.html · 02 홈 · 길드 찾기). F-01·F-02·F-06 / US-01·05
// 위쪽(메뉴·검색·제목·분야 탭·길드 카드 4장)은 시안 좌표 그대로 그리고, 그 아래에 전투 결과 도착 카드와 내 운동 기록을 잇는다.
// 데이터: 내 계정(API-005)·캐릭터(API-007)·내 제출 목록(API-029), 길드가 있으면 길드 정보(API-010)·주간 보스(API-046),
// 없으면 추천 길드(/guilds/recommended). 길드 정보·추천 길드는 실패해도 홈 전체를 막지 않는다.
// 2026-11-24 팀 결정으로 사람 확인 기능(받은 확인 요청)은 없앴다.
// 2026-12-05: 검색창 아래에 내 프로필·캐릭터 카드를 두고, 그 아래 내용(제목·탭·길드 카드)은 PROFILE_H만큼 내려 그린다.
// 길드 소속에 따라 바뀌는 글자·버튼은 데이터를 받은 뒤에만 그린다 (깜박임 방지). 당겨서 새로고침할 때만 새로고침 표시를 띄운다.
// '길드 새로 만들기'는 길드가 없을 때만 길드 카드 위 오른쪽에 둔다 (2026-12-07: 길드가 있는데도 보이던 것을 뺌. 길드는 하나만 가입 가능).
// 2026-12-07: 길드 카드 아래에 '운동 시작' 버튼을 다시 둔다 (탭 바의 '운동'과 같은 곳으로 감). 길드 카드는 대표 사진·길드원 프로필을 그린다.
import { useAttendancePrompt } from '../../src/attendance/useAttendancePrompt';
import { useCallback, useRef, useState } from 'react';
import { RefreshControl, ScrollView, View, useWindowDimensions } from 'react-native';
import { useFocusEffect } from 'expo-router';
import type { RecommendedGuild } from '../../src/api/account';
import type { GuildBoss } from '../../src/api/game';
import type { GuildMember } from '../../src/home/api';
import { api, game } from '../../src/auth/session';
import { capExceeded, exerciseName, skillName, statusCopy } from '../../src/game/rules';
import { errorMessage, useLoad } from '../../src/game/useLoad';
import { partialTracker } from '../../src/game/partial';
import { useGuildBookmarks } from '../../src/guild/bookmarks';
import { TAB_SPACE, TabBar } from '../../src/ui/TabBar';
import { home, type Guild } from '../../src/home/api';
import { ProfileAvatar } from '../../src/home/ProfileAvatar';
import {
  CARD_SLOTS, GuildCard, MENU, PLUS, RecordRow, SEARCH, Sheet, CloseX, TONE_COLOR, abs, kstShort,
} from '../../src/home/design';
import {
  ErrorState, FRAME, PartialNotice, ICON, Icon, Loading, PrimaryButton, Scrim, SecondaryButton, Tap, Txt, colors, useGo,
} from '../../src/ui/kit';

const TABS = ['전체', '하체', '상체', '코어', '유산소'];
const PROFILE_H = 76; // 프로필 카드(56) + 아래 여백
const PROFILE_TOP = 108;

export default function Home() {
  const go = useGo();
  useAttendancePrompt(); // 하루 한 번 출석 팝업 (2026-12-02)
  const { height } = useWindowDimensions();
  const { data, error, errorKind, loading, reload } = useLoad(async () => {
    const [me, character, list] = await Promise.all([api.me(), game.myCharacter(), game.mySubmissions(10)]);
    // 길드 정보·추천 길드는 실패해도 홈 전체를 막지 않는다 (실패하면 '일부만 불러옴' 띠)
    const t = partialTracker();
    let guild: Guild | null = null;
    let boss: GuildBoss | null = null;
    let members: GuildMember[] | null = null;
    let recommended: RecommendedGuild[] | null = null;
    if (me.guildId) {
      // 길드원 목록은 카드의 프로필 동그라미에만 쓰여 실패해도 '일부만 불러옴'을 띄우지 않는다
      [guild, boss, members] = await Promise.all([
        t.soft(home.guild(me.guildId)), t.soft(game.guildBoss(me.guildId)),
        home.members(me.guildId, 3).then((p) => p.items).catch(() => null),
      ]);
    } else {
      recommended = await t.soft(api.recommendedGuilds());
    }
    return { me, character, submissions: list.items, guild, boss, members, recommended, partial: t.partial };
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

  const [picked, setPicked] = useState<RecommendedGuild | null>(null);
  const bookmarks = useGuildBookmarks();
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const join = async () => {
    if (!picked || joining) return;
    setJoining(true); setJoinError(null);
    try {
      const res = await api.joinGuild(picked.guildId);
      setPicked(null);
      await reload();
      go('GuildDetail', { id: res.guildId });
    } catch (e) {
      setJoinError(errorMessage(e, '길드에 가입하지 못했어요.'));
    } finally {
      setJoining(false);
    }
  };

  const hasGuild = !!data?.me.guildId;
  // 위쪽 시안 영역 높이: 길드 카드 4장이면 746까지, 내 길드 카드 2장이면 498까지
  const topH = (data && hasGuild ? 498 : 762) + PROFILE_H;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentContainerStyle={{ minHeight: Math.max(height, FRAME.height), paddingBottom: 140 }}
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={() => void onPull()} tintColor={colors.accent} />}
      >
        <View style={{ height: topH }}>
          {/* 메뉴 열기 */}
          <Tap to="HomeMenu" label="메뉴 열기" style={abs({ left: 12, top: 50, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' })}>
            <Icon d={MENU} size={24} color={colors.text} />
          </Tap>

          {/* 운동 검색: 누르면 검색 화면(카테고리별 운동 목록)을 연다 (2026-12-02). 모양은 시안 검색창 그대로 */}
          <Tap to="ExerciseSearch" label="운동 검색" style={abs({ left: 64, right: 20, top: 50, height: 44, paddingLeft: 20, paddingRight: 8, borderRadius: 999, borderWidth: 1.5, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 8 })}>
            <Txt size={14} color="#757575" style={{ flex: 1 }}>운동 검색</Txt>
            <View style={{ width: 36, height: 36, borderRadius: 999, alignItems: 'center', justifyContent: 'center' }}>
              <Icon d={SEARCH} size={20} color={colors.text} />
            </View>
          </Tap>

          {/* 내 프로필·캐릭터 (2026-12-05: 위로 옮김) */}
          {data ? (
            <Tap to="CharacterStats" label={`내 캐릭터, ${data.me.nickname}, 레벨 ${data.character.level}`}
              style={abs({ left: 20, right: 20, top: PROFILE_TOP, height: 56, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1.5, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 12 })}>
              <ProfileAvatar userId={data.me.id} avatarId={data.character.avatarId} size={38} />
              <View style={{ flex: 1, gap: 2 }}>
                <Txt w={700} size={15} numberOfLines={1}>{data.me.nickname}</Txt>
                <Txt size={12} color={colors.textSecondary} numberOfLines={1}>
                  {data.guild ? data.guild.name : '소속 길드 없음'}{data.character.exp.pending > 0 ? ` · +${data.character.exp.pending} 확정 대기` : ''}
                </Txt>
              </View>
              <Txt w={800} size={14} color={colors.accent}>LV.{data.character.level}</Txt>
              <Icon d={ICON.next} size={18} color={colors.textTertiary} />
            </Tap>
          ) : (
            <View style={abs({ left: 20, right: 20, top: PROFILE_TOP, height: 56, borderRadius: 16, backgroundColor: colors.surface })} />
          )}

          {/* 프로필 아래 내용은 PROFILE_H만큼 내려 그린다 (안쪽 좌표는 시안 그대로) */}
          {/* box-none: 이 겹친 영역이 위의 프로필 카드 누르기를 가로채지 않게 */}
          <View pointerEvents="box-none" style={abs({ left: 0, right: 0, top: PROFILE_H, height: topH - PROFILE_H })}>

          {/* 제목 (데이터를 받은 뒤에만: 길드 소속에 따라 글자가 다름) */}
          {data && (
            <Txt face="display" size={24} lh={1.18} ls={-0.5} accessibilityRole="header" style={abs({ left: 20, top: 112 })}>
              {hasGuild ? '오늘도 같이' : '함께할 길드를'}{'\n'}
              <Txt face="display" size={24} color={colors.accent}>{hasGuild ? '한 세트!' : '찾아보십시오'}</Txt>
            </Txt>
          )}

          {/* 길드 새로 만들기 (길드 카드 위 오른쪽, 길드가 없을 때만) */}
          {data && !hasGuild && (
            <Tap label="길드 새로 만들기" to="GuildCreate"
              style={abs({ right: 20, top: 118, height: 43, paddingLeft: 10, paddingRight: 14, borderRadius: 999, borderWidth: 1.5, borderColor: colors.borderStrong, flexDirection: 'row', alignItems: 'center', gap: 6 })}>
              <Icon d={PLUS} size={16} color={colors.accent} />
              <Txt w={700} size={14}>길드 새로 만들기</Txt>
            </Tap>
          )}

          {/* 분야 탭 — TODO: 추천 길드에 분야 값이 없어 아직 거르지 않는다 */}
          {data && !hasGuild && (
            <View style={abs({ left: 20, right: 0, top: 194, flexDirection: 'row', gap: 24, overflow: 'hidden' })}>
              {TABS.map((t, i) => (
                <Tap key={t} label={t} style={{ height: 44, paddingHorizontal: 2, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                  <Txt w={i === 0 ? 700 : 500} size={16} color={i === 0 ? colors.text : colors.textTertiary}>{t}</Txt>
                  <View style={{ width: 22, height: 3, borderRadius: 999, backgroundColor: i === 0 ? colors.accent : 'transparent' }} />
                </Tap>
              ))}
            </View>
          )}

          {/* 길드 카드 자리 */}
          {!data && loading && <View style={abs({ left: 0, right: 0, top: 250, height: 496 })}><Loading /></View>}
          {!data && !loading && (
            <View style={abs({ left: 0, right: 0, top: 250, height: 496 })}>
              <ErrorState message={error ?? '기록을 불러오지 못했어요'} kind={errorKind} onRetry={reload} />
            </View>
          )}
          {data && (hasGuild
            ? <MyGuild guildId={data.me.guildId!} guild={data.guild} boss={data.boss} members={data.members} onOpen={() => go('GuildDetail', { id: data.me.guildId! })} />
            : <Recommended list={data.recommended} saved={bookmarks.ids} onPick={(g) => { setJoinError(null); setPicked(g); }} />)}
          </View>
        </View>

        {data && (
          <View style={{ paddingHorizontal: 20, gap: 24 }}>
            {!data.me.guildId && (
              <Tap to="GuildJoin" style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, marginTop: -12 }}>
                <Txt w={600} size={14} color={colors.textSecondary}>초대 코드로 가입하기</Txt>
              </Tap>
            )}

            {/* 운동 시작 (2026-12-07 다시 둠. 탭 바 '운동'과 같은 운동 고르기 화면) */}
            <PrimaryButton label="운동 시작" to="WorkoutSelectCard" style={{ width: '100%' }} />

            <BattleResult submissions={data.submissions} />

            {/* 내 운동 기록 */}
            <View style={{ gap: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Txt w={700} size={17} accessibilityRole="header">내 운동 기록</Txt>
                <Tap to="WorkoutRecord" label="운동 기록 전체 보기" style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 2, paddingLeft: 12 }}>
                  <Txt w={600} size={13} color={colors.textSecondary}>전체 보기</Txt>
                  <Icon d={ICON.next} size={14} color={colors.textSecondary} />
                </Tap>
              </View>
              {error && <Txt size={13} color={TONE_COLOR.danger}>최신 기록을 불러오지 못했어요. 아래로 당겨 다시 불러오세요.</Txt>}
              {data.submissions.length === 0 ? (
                <View style={{ borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, padding: 20, alignItems: 'center', gap: 4 }}>
                  <Txt size={14}>아직 운동 기록이 없어요</Txt>
                  <Txt size={13} color={colors.textSecondary}>아래 '운동' 탭에서 첫 기록을 남겨 보세요.</Txt>
                </View>
              ) : (
                <View style={{ borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' }}>
                  {data.submissions.slice(0, 5).map((x, i) => {
                    const copy = statusCopy(x.status);
                    return (
                      <RecordRow key={x.id} divider={i > 0}
                        title={`${exerciseName(x.exerciseCode)} ${x.countedReps}회`} sub={kstShort(x.startedAt)}
                        chip={copy.chip} chipColor={TONE_COLOR[copy.tone]}
                        label={`${exerciseName(x.exerciseCode)} ${x.countedReps}회, ${copy.chip}`}
                        onPress={() => go('Preview', { id: x.id })} />
                    );
                  })}
                </View>
              )}
            </View>
          </View>
        )}
      </ScrollView>

      {/* 일부만 불러옴: 길드·보스·추천 길드 조회가 실패했을 때 (2026-12-06) */}
      {data?.partial && <PartialNotice message="길드 정보를 일부 불러오지 못했어요" onRetry={() => void reload()} style={{ position: 'absolute', left: 16, right: 16, bottom: TAB_SPACE }} />}

      {/* 아래 내비게이션 바 (2026-12-06). '운동 시작' 고정 버튼은 바의 '운동' 탭으로 옮겼다 */}
      <TabBar active="home" guildId={data ? data.me.guildId : undefined} />

      {/* 추천 길드 가입 시트 */}
      {picked && (
        <View style={abs({ left: 0, right: 0, top: 0, bottom: 0 })}>
          <Tap label="닫기" onPress={() => setPicked(null)} style={abs({ left: 0, right: 0, top: 0, bottom: 0 })}><Scrim /></Tap>
          <Sheet label="길드 가입">
            <CloseX onPress={() => setPicked(null)} />
            <Txt face="display" size={20} align="center" style={{ marginTop: 8, paddingHorizontal: 32 }}>{picked.name}</Txt>
            <Txt size={14} lh={1.5} color={colors.textSecondary} align="center" style={{ marginTop: 8 }}>길드원 {picked.memberCount}명 · 함께 주간 보스를 공략합니다.</Txt>
            {joinError && <Txt size={13} color={TONE_COLOR.danger} align="center" style={{ marginTop: 12 }} accessibilityLiveRegion="polite">{joinError}</Txt>}
            <PrimaryButton label="길드 가입하기" onPress={join} loading={joining} style={{ marginTop: 28 }} />
          </Sheet>
        </View>
      )}
    </View>
  );
}

/** 추천 길드 (시안 길드 카드 4장 자리에 앞에서부터 채운다) */
function Recommended({ list, saved, onPick }: { list: RecommendedGuild[] | null; saved: string[]; onPick: (g: RecommendedGuild) => void }) {
  if (list === null) {
    return <View style={abs({ left: 20, right: 20, top: 250 })}><Txt size={13} color={colors.textSecondary}>추천 길드를 불러오지 못했어요. 아래로 당겨 다시 불러오세요.</Txt></View>;
  }
  if (list.length === 0) {
    return <View style={abs({ left: 20, right: 20, top: 250 })}><Txt size={13} lh={1.5} color={colors.textSecondary}>아직 추천할 길드가 없어요. 길드를 만들거나 초대 코드로 가입할 수 있어요.</Txt></View>;
  }
  return (
    <>
      {list.slice(0, CARD_SLOTS.length).map((g, i) => (
        <GuildCard key={g.guildId} slot={CARD_SLOTS[i]} name={g.name} sub={`길드원 ${g.memberCount}명`} count={`+${g.memberCount}`}
          guildId={g.guildId} memberCount={g.memberCount}
          arrow={i === CARD_SLOTS.length - 1} bookmarked={saved.includes(g.guildId)}
          label={`${g.name} 길드 보기, 길드원 ${g.memberCount}명${saved.includes(g.guildId) ? ', 저장한 길드' : ''}`} onPress={() => onPick(g)} />
      ))}
    </>
  );
}

/** 내 길드·이번 주 보스 (시안 길드 카드 위 두 장 자리) */
function MyGuild({ guildId, guild, boss, members, onOpen }: { guildId: string; guild: Guild | null; boss: GuildBoss | null; members: GuildMember[] | null; onOpen: () => void }) {
  return (
    <>
      <GuildCard slot={CARD_SLOTS[0]} name={guild?.name ?? '길드 정보를 불러오지 못했어요'} sub="내 길드"
        count={guild ? `${guild.memberCount}명` : undefined} arrow guildId={guildId}
        memberCount={guild?.memberCount} members={members ?? undefined}
        label={`내 길드${guild ? `, ${guild.name}` : ''} 보기`} onPress={onOpen} />
      <GuildCard slot={CARD_SLOTS[1]} name={boss?.enemyName ? `이번 주 보스 · ${boss.enemyName}` : '이번 주 보스'}
        sub={boss ? `체력 ${boss.hp.toLocaleString()} / ${boss.hpMax.toLocaleString()}` : '보스 정보를 불러오지 못했어요'} art="boss_reaper"
        label={boss ? `이번 주 보스, 길드 피해 ${boss.guildTotalDamage}` : '이번 주 보스'} onPress={onOpen} />
    </>
  );
}

/** 전투 결과 도착 카드. 아직 결과를 열어 보지 않았는지는 서버에 없어서, 가장 최근 지급 완료 건을 보여 준다 [제안] */
function BattleResult({ submissions }: { submissions: { id: string; status: string; exerciseCode: string; countedReps: number; reservedReps: number }[] }) {
  const latest = submissions.find((x) => x.status === 'REWARDED');
  if (!latest) return null;
  const over = capExceeded(latest);
  return (
    <View style={{ borderRadius: 22, backgroundColor: colors.accent, padding: 18, gap: 8 }}>
      <View style={{ alignSelf: 'flex-start', height: 26, paddingHorizontal: 10, borderRadius: 999, backgroundColor: '#000000', justifyContent: 'center' }}>
        <Txt w={700} size={13} color={colors.accent}>전투 결과 도착</Txt>
      </View>
      <Txt face="display" size={22} color="#000000">{over ? '일일 상한 초과' : `${skillName(latest.exerciseCode)} ×${latest.reservedReps}`}</Txt>
      <Txt size={14} color="#3F5A12">{exerciseName(latest.exerciseCode)} {latest.countedReps}회가 전투가 됐어요.</Txt>
      <SecondaryButton label={over ? '결과 보기' : '리플레이 보기'} to={over ? 'ResultCard' : 'Replay'} params={{ id: latest.id }}
        bg="#000000" color={colors.accent} style={{ marginTop: 6, width: '100%' }} />
    </View>
  );
}

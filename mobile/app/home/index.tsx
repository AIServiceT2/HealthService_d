// 홈 (시안 design 2/screens/Home.html · 02 홈). F-01·F-02·F-06 / US-01·05
// 데이터: 내 계정(API-005)·캐릭터(API-007)·내 제출 목록(API-029), 길드가 있으면 길드 정보(API-010)·주간 보스(API-046).
// 길드 정보·보스는 실패해도 홈 전체를 막지 않는다.
// 2026-11-24 팀 결정으로 사람 확인 기능(받은 확인 요청)은 없앴다.
// 2026-12-07: 이시은 요청(참고 이미지: 어두운 골프 클럽 앱)으로 배치를 바꿈 — 햄버거·검색 / 인사 / 큰 카드(전투 결과·보스) / 옆으로 넘기는 내 운동 기록.
// 길드 카드·추천 길드·길드 만들기는 홈에서 뺐다. 길드는 하단 바 '길드' 탭에서 본다 (2026-12-07 이시은 요청).
// 당겨서 새로고침할 때만 새로고침 표시를 띄운다.
import { useAttendancePrompt } from '../../src/attendance/useAttendancePrompt';
import { useCallback, useRef, useState, type ReactNode } from 'react';
import { RefreshControl, ScrollView, View, useWindowDimensions } from 'react-native';
import { useFocusEffect } from 'expo-router';
import type { GuildBoss } from '../../src/api/game';
import { api, game } from '../../src/auth/session';
import { capExceeded, exerciseName, skillName, statusCopy } from '../../src/game/rules';
import { useLoad } from '../../src/game/useLoad';
import { partialTracker } from '../../src/game/partial';
import { TAB_SPACE, TabBar } from '../../src/ui/TabBar';
import { home, type Guild } from '../../src/home/api';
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
    if (me.guildId) {
      [guild, boss] = await Promise.all([t.soft(home.guild(me.guildId)), t.soft(game.guildBoss(me.guildId))]);
    }
    return { me, character, submissions: list.items, guild, boss, partial: t.partial };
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

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentContainerStyle={{ minHeight: Math.max(height, FRAME.height), paddingTop: 50, paddingBottom: 140, gap: 24 }}
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={() => void onPull()} tintColor={colors.accent} />}
        showsVerticalScrollIndicator={false}
      >
        {/* 햄버거(메뉴 열기)는 원래 자리(왼쪽 위 left 12, top 50) + 운동 검색 */}
        <View style={{ height: 44, paddingLeft: 12, paddingRight: 20, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Tap to="HomeMenu" label="메뉴 열기" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Icon d={MENU} size={24} color={colors.text} />
          </Tap>
          <Tap to="ExerciseSearch" label="운동 검색" style={{ flex: 1, height: 44, paddingHorizontal: 16, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Icon d={SEARCH} size={20} color={colors.accent} />
            <Txt size={14} color={colors.textTertiary}>운동 검색</Txt>
          </Tap>
        </View>

        {/* 인사 + 소속 길드. 오른쪽 프로필 사진 → 마이페이지 */}
        <View style={{ paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 }}>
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
          {data && (
            <Tap to="MyPage" label="마이페이지">
              <ProfileAvatar userId={data.me.id} avatarId={data.character.avatarId} size={44} />
            </Tap>
          )}
        </View>

        {!data && (
          <View style={{ height: 420 }}>
            {loading ? <Loading /> : <ErrorState message={error ?? '기록을 불러오지 못했어요'} kind={errorKind} onRetry={reload} />}
          </View>
        )}

        {data && (
          <>
            {/* 큰 카드: 전투 결과 도착 / 이번 주 보스 / 오늘의 운동 */}
            <View style={{ paddingHorizontal: 20 }}>
              <HeroCard submissions={data.submissions} boss={data.boss} />
            </View>

            {/* 내 운동 기록 — 옆으로 넘기는 카드 (참고 이미지 'Popular Golf Clubs Near You' 자리) */}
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

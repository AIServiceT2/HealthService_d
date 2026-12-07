// 길드 홈 (시안 'GuildHome', 가입 후 내 길드). API-005·010·046.
// 2026-11-24 팀 결정으로 사람 확인 기능이 빠져 '확인 요청 목록' 들어가기를 '길드 채팅'으로 바꿨다.
// 친구 초대는 초대 코드를 만들 수 있는 길드장에게만 보인다 (API-012 GUILD_LEADER).
// 2026-12-07 이시은 요청: 하단 바 '길드' 탭을 '운동 기록'으로 바꿈. 길드는 내 정보(마이페이지)에서 들어온다.
import { View } from 'react-native';
import { BackButton, EmptyState, ErrorState, Loading, PartialNotice, PrimaryButton, Screen, useGo } from '../../src/ui/kit';
import { useGuildBookmarks } from '../../src/guild/bookmarks';
import { GuildHomeBody } from '../../src/guild/design';
import { useMyGuild } from '../../src/guild/useMyGuild';
import { useLoad } from '../../src/game/useLoad';
import { fieldLabel, fieldsText, profileApi } from '../../src/profile/api';
import { TAB_SPACE, TabBar } from '../../src/ui/TabBar';

export default function GuildHome() {
  const go = useGo();
  const { data, error, errorKind, loading, reload } = useMyGuild();
  const bookmarks = useGuildBookmarks();
  // 분야 칩 (길드 프로필 API). 실패해도 화면은 그린다
  const guildId = data?.guild?.id;
  const profile = useLoad(async () => (guildId ? profileApi.guildProfile(guildId).catch(() => null) : null), [guildId]);

  if (!data || !data.guild) {
    return (
      <Screen>
        <BackButton />
        <View style={{ position: 'absolute', left: 0, right: 0, top: 100, bottom: 0 }}>
          {!data
            ? (loading ? <Loading /> : <ErrorState message={error ?? '길드 정보를 불러오지 못했어요'} kind={errorKind} onRetry={reload} />)
            // 2026-12-07 이시은 요청: '길드 만들기'(GuildCreate)로 가는 버튼은 없앰 → 길드 찾기(가입 화면)로
            : <EmptyState message={'아직 가입한 길드가 없어요.\n길드에 가입해 친구와 주간 보스를 공략해 보세요.'}
              action={<PrimaryButton label="길드 찾아보기" to="GuildJoin" style={{ marginTop: 8 }} />} />}
        </View>
        <TabBar active="guild" />
      </Screen>
    );
  }

  const { me, guild, boss } = data;
  const isLeader = me.id === guild.leader.userId;
  return (
    <Screen>
      <GuildHomeBody
        name={guild.name}
        memberCount={guild.memberCount}
        leaderName={guild.leader.nickname}
        // 칩 한 줄에 들어가게 3개 이상이면 '하체 외 2'로 줄인다
        fieldsLabel={(() => {
          const f = profile.data?.fields ?? [];
          return f.length > 2 ? `${fieldLabel(f[0])} 외 ${f.length - 1}` : fieldsText(f);
        })()}
        boss={boss}
        onInvite={isLeader ? () => go('GuildInvite', { id: guild.id, name: guild.name }) : undefined}
        onChat={() => go('GuildChat')}
        bottomSpace={TAB_SPACE}
        bookmarked={bookmarks.has(guild.id)}
      />
      {/* 일부만 불러옴: 보스 정보 조회가 실패했을 때 */}
      {data.partial && <PartialNotice message="이번 주 보스 정보를 불러오지 못했어요" onRetry={() => void reload()} style={{ position: 'absolute', left: 20, right: 20, top: 112 }} />}
      {/* 2026-12-07: 하단 바에 '길드' 탭이 없어져, 길드는 '내 정보' 아래 화면으로 본다 */}
      <TabBar active="guild" />
    </Screen>
  );
}

// 길드 상세 (시안 'GuildDetail'). API-005·010·011·046, 소속원이 아니면 추천 길드 목록에서 이름·인원을 찾는다.
// 길드 정보는 소속원만 볼 수 있다(API-010 GUILD_MEMBER, 아니면 403).
// - 소속원: 실제 이름·길드장·인원·보스. 길드장에게는 친구 초대, 길드원에게는 운동 시작.
// - 소속원이 아님: 시안처럼 '길드 가입하기' → 가입 확인 팝업 (추천 길드 가입 POST /guilds/{id}/members/me).
// 길드 사진·소개·분야는 서버에 없어 시안 자리표시로 둔다. 2026-12-07: 참고 이미지(골프 클럽 앱) 모양으로 바꾸고 소개·보스·길드원·채팅 탭을 둠 (src/guild/design.tsx).
// 길드 저장(북마크)은 이 기기에만 저장한다 (src/guild/bookmarks.ts, 2026-12-06). 저장하면 스낵바로 알린다.
// 길드원·보스 조회가 실패하면 나머지는 보여 주고 '일부만 불러옴' 띠를 띄운다.
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { HttpError } from '../../../src/api/http';
import { api, game } from '../../../src/auth/session';
import { useLoad } from '../../../src/game/useLoad';
import { home } from '../../../src/home/api';
import { BackButton, BottomArea, ErrorState, Loading, PartialNotice, PrimaryButton, Screen, useGo } from '../../../src/ui/kit';
import { useGuildBookmarks } from '../../../src/guild/bookmarks';
import { partialTracker } from '../../../src/game/partial';
import { snack } from '../../../src/ui/snack';
import { GuildDetailBody, avatarFill } from '../../../src/guild/design';
import { guildIntro } from '../../../src/guild/intro';
import { TAB_SPACE, TabBar } from '../../../src/ui/TabBar';

export default function GuildDetail() {
  const go = useGo();
  const params = useLocalSearchParams<{ id: string; name?: string; count?: string; tab?: string }>();
  const id = params.id;
  const { data, error, errorKind, loading, reload } = useLoad(async () => {
    const me = await api.me();
    const t = partialTracker();
    try {
      const [guild, members, boss, intro] = await Promise.all([
        home.guild(id), t.soft(home.members(id)), t.soft(game.guildBoss(id)), guildIntro(id),
      ]);
      return { me, member: true as const, guild, members: members?.items ?? null, boss, intro, partial: t.partial };
    } catch (e) {
      // 소속원이 아니면 403 (API-010) → 가입 전 화면. 이름·인원은 추천 길드 목록에 있으면 쓴다.
      if (!(e instanceof HttpError && e.status === 403)) throw e;
      const rec = await api.recommendedGuilds().then((list) => list.find((g) => g.guildId === id) ?? null).catch(() => null);
      return { me, member: false as const, rec };
    }
  }, [id], { key: `guild:${id}` });
  const bookmarks = useGuildBookmarks();
  const saved = bookmarks.has(id);
  const toggleSave = async () => {
    const on = await bookmarks.toggle(id);
    snack(on ? '길드를 저장했어요' : '저장을 취소했어요', on ? 'success' : 'info', on ? undefined : { action: { label: '되돌리기', onPress: () => void bookmarks.toggle(id) } });
  };

  if (!data) {
    return (
      <Screen>
        <BackButton />
        <View style={{ position: 'absolute', left: 0, right: 0, top: 100, bottom: 0 }}>
          {loading ? <Loading /> : <ErrorState message={error ?? '길드 정보를 불러오지 못했어요'} kind={errorKind} onRetry={reload} />}
        </View>
        {/* 하단 바 '길드' 탭으로 왔으면 불러오는 동안에도 하단 바는 그대로 둔다 (2026-12-07) */}
        {params.tab === '1' && <TabBar active="guild" />}
      </Screen>
    );
  }

  if (!data.member) {
    const name = data.rec?.name ?? params.name;
    const count = data.rec?.memberCount ?? (params.count ? Number(params.count) : undefined);
    return (
      <Screen>
        <GuildDetailBody name={name} memberCount={count} bookmarked={saved} onBookmark={() => void toggleSave()} />
        <BottomArea>
          <PrimaryButton
            label="길드 가입하기"
            to="GuildJoinConfirm"
            params={{ id, ...(name ? { name } : null), ...(count != null ? { count: String(count) } : null) }}
          />
        </BottomArea>
      </Screen>
    );
  }

  const { me, guild, members, boss } = data;
  const isLeader = me.id === guild.leader.userId;
  const invite = () => go('GuildInvite', { id: guild.id, name: guild.name });

  return (
    <Screen>
      <GuildDetailBody
        name={guild.name}
        sub={`길드장 ${guild.leader.nickname}`}
        memberCount={guild.memberCount}
        avatarFills={members?.map((_, i) => avatarFill(i))}
        boss={boss}
        intro={data.intro}
        onInvite={isLeader ? invite : undefined}
        bookmarked={saved}
        onBookmark={() => void toggleSave()}
        members={members}
        onChat={me.guildId === guild.id ? () => go('GuildChat') : undefined}
      />
      {data.partial && <PartialNotice message="길드원·보스 정보를 불러오지 못했어요" onRetry={reload} style={{ position: 'absolute', left: 20, right: 20, top: 112 }} />}
      <BottomArea style={{ bottom: TAB_SPACE }}>
        {isLeader
          ? <PrimaryButton label="친구 초대하기" onPress={invite} />
          : <PrimaryButton label="운동 시작" to="WorkoutSelectCard" />}
      </BottomArea>
      {/* 내 길드일 때만 아래 내비게이션 바 */}
      {me.guildId === guild.id && <TabBar active="guild" guildId={me.guildId} />}
    </Screen>
  );
}

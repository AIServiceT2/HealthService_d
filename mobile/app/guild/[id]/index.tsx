// 길드 상세 (시안 'GuildDetail'). API-005·010·011·046, 소속원이 아니면 추천 길드 목록에서 이름·인원을 찾는다.
// 길드 정보는 소속원만 볼 수 있다(API-010 GUILD_MEMBER, 아니면 403).
// - 소속원: 실제 이름·길드장·인원·보스. 길드장에게는 친구 초대, 길드원에게는 운동 시작.
// - 소속원이 아님: 시안처럼 '길드 가입하기' → 가입 확인 팝업 (추천 길드 가입 POST /guilds/{id}/members/me).
// 길드 사진·소개·분야·저장은 서버에 없어 시안 자리표시로 둔다.
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { HttpError } from '../../../src/api/http';
import { api, game } from '../../../src/auth/session';
import { useLoad } from '../../../src/game/useLoad';
import { home } from '../../../src/home/api';
import { BackButton, BottomArea, ErrorState, Loading, PrimaryButton, Screen, useGo } from '../../../src/ui/kit';
import { GuildDetailBody, avatarFill } from '../../../src/guild/design';

export default function GuildDetail() {
  const go = useGo();
  const params = useLocalSearchParams<{ id: string; name?: string; count?: string }>();
  const id = params.id;
  const { data, error, loading, reload } = useLoad(async () => {
    const me = await api.me();
    try {
      const [guild, members, boss] = await Promise.all([
        home.guild(id), home.members(id).catch(() => null), game.guildBoss(id).catch(() => null),
      ]);
      return { me, member: true as const, guild, members: members?.items ?? null, boss };
    } catch (e) {
      // 소속원이 아니면 403 (API-010) → 가입 전 화면. 이름·인원은 추천 길드 목록에 있으면 쓴다.
      if (!(e instanceof HttpError && e.status === 403)) throw e;
      const rec = await api.recommendedGuilds().then((list) => list.find((g) => g.guildId === id) ?? null).catch(() => null);
      return { me, member: false as const, rec };
    }
  }, [id]);

  if (!data) {
    return (
      <Screen>
        <BackButton />
        <View style={{ position: 'absolute', left: 0, right: 0, top: 100, bottom: 0 }}>
          {loading ? <Loading /> : <ErrorState message={error ?? '길드 정보를 불러오지 못했어요'} onRetry={reload} />}
        </View>
      </Screen>
    );
  }

  if (!data.member) {
    const name = data.rec?.name ?? params.name;
    const count = data.rec?.memberCount ?? (params.count ? Number(params.count) : undefined);
    return (
      <Screen>
        <GuildDetailBody name={name} memberCount={count} />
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
        onInvite={isLeader ? invite : undefined}
      />
      <BottomArea>
        {isLeader
          ? <PrimaryButton label="친구 초대하기" onPress={invite} />
          : <PrimaryButton label="운동 시작" to="WorkoutSelectCard" />}
      </BottomArea>
    </Screen>
  );
}

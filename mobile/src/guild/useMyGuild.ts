// 내 길드 불러오기: API-005(/me의 guildId) → API-010 길드 정보 · API-011 길드원 · API-046 주간 보스.
// 길드원·보스는 실패해도 화면을 그릴 수 있게 null로 두고 partial=true로 알린다 (일부만 불러옴). 길드가 없으면 guild가 null.
import { api, game } from '../auth/session';
import { useLoad } from '../game/useLoad';
import { home } from '../home/api';
import { partialTracker } from '../game/partial';

export function useMyGuild(opts: { members?: boolean; boss?: boolean } = {}) {
  const { members = false, boss = true } = opts;
  return useLoad(async () => {
    const me = await api.me();
    if (!me.guildId) return { me, guild: null, members: null, boss: null, partial: false };
    const t = partialTracker();
    const [guild, list, b] = await Promise.all([
      home.guild(me.guildId),
      members ? t.soft(home.members(me.guildId).then((r) => r.items)) : Promise.resolve(null),
      boss ? t.soft(game.guildBoss(me.guildId)) : Promise.resolve(null),
    ]);
    return { me, guild, members: list, boss: b, partial: t.partial };
  }, [members, boss], { key: `myGuild:${members}:${boss}` });
}

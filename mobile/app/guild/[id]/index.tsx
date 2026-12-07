// 길드 상세 (시안 'GuildDetail'). API-005·010·011·046, 소속원이 아니면 추천 길드 목록에서 이름·인원을 찾는다.
// 길드 정보는 소속원만 볼 수 있다(API-010 GUILD_MEMBER, 아니면 403).
// - 소속원: 실제 이름·길드장·인원·보스. 모두에게 운동 시작, 길드장에게는 위쪽 친구 초대 버튼도.
// - 소속원이 아님: 시안처럼 '길드 가입하기' → 가입 확인 팝업 (추천 길드 가입 POST /guilds/{id}/members/me).
// 길드 대표 사진·소개·분야(여러 개)는 길드 프로필 API([추가] /guilds/{id}/profile·image, 2026-12-07). 길드장은 대표 사진을 바꿀 수 있다.
// 예전에 만든 사람 기기에만 저장한 소개는 서버 소개가 없을 때만 보여 준다.
// 2026-12-07: 참고 이미지(골프 클럽 앱) 모양으로 바꾸고 소개·보스·길드원·채팅 탭을 둠 (src/guild/design.tsx).
// 길드 저장(북마크)은 이 기기에만 저장한다 (src/guild/bookmarks.ts, 2026-12-06). 저장하면 스낵바로 알린다.
// 길드원·보스 조회가 실패하면 나머지는 보여 주고 '일부만 불러옴' 띠를 띄운다.
import { useState } from 'react';
import { View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams } from 'expo-router';
import { HttpError } from '../../../src/api/http';
import { api, game } from '../../../src/auth/session';
import { useLoad } from '../../../src/game/useLoad';
import { home } from '../../../src/home/api';
import { BackButton, BottomArea, ErrorState, Loading, PartialNotice, PrimaryButton, Screen, useGo } from '../../../src/ui/kit';
import { useGuildBookmarks } from '../../../src/guild/bookmarks';
import { partialTracker } from '../../../src/game/partial';
import { snack } from '../../../src/ui/snack';
import { GuildDetailBody } from '../../../src/guild/design';
import { guildIntro } from '../../../src/guild/intro';
import { fieldsText, profileApi } from '../../../src/profile/api';
import { shrinkImage } from '../../../src/media/shrinkImage';
import { TAB_SPACE, TabBar } from '../../../src/ui/TabBar';

/** 길드 프로필과 대표 사진. 사진은 프로필이 '있다'(hasImage)고 할 때만 받는다 — 없는 사진을 요청하면 서버가 404를 줘서
 *  브라우저 콘솔에 오류처럼 찍혔다 (2026-12-07). 프로필 조회가 실패하면 사진도 요청하지 않는다 */
async function profileAndImage(id: string) {
  const profile = await profileApi.guildProfile(id).catch(() => null);
  const image = profile?.hasImage ? await profileApi.guildImage(id).catch(() => null) : null;
  return { profile, image };
}

export default function GuildDetail() {
  const go = useGo();
  const params = useLocalSearchParams<{ id: string; name?: string; count?: string }>();
  const id = params.id;
  const { data, error, errorKind, loading, reload } = useLoad(async () => {
    const me = await api.me();
    const t = partialTracker();
    try {
      const [guild, members, boss, localIntro, { profile, image }] = await Promise.all([
        home.guild(id), t.soft(home.members(id)), t.soft(game.guildBoss(id)), guildIntro(id), profileAndImage(id),
      ]);
      const intro = profile?.intro ?? localIntro;
      return { me, member: true as const, guild, members: members?.items ?? null, boss, intro, profile, image, partial: t.partial };
    } catch (e) {
      // 소속원이 아니면 403 (API-010) → 가입 전 화면. 이름·인원은 추천 길드 목록에 있으면 쓴다.
      if (!(e instanceof HttpError && e.status === 403)) throw e;
      const [rec, { profile, image }] = await Promise.all([
        api.recommendedGuilds().then((list) => list.find((g) => g.guildId === id) ?? null).catch(() => null),
        profileAndImage(id),
      ]);
      return { me, member: false as const, rec, profile, image };
    }
  }, [id], { key: `guild:${id}` });
  const bookmarks = useGuildBookmarks();
  // 대표 사진 바꾸기 (길드장만). 올린 사진을 바로 보여 주고, 실패하면 스낵바로 알린다
  const [newImage, setNewImage] = useState<string | null>(null);
  const [imageBusy, setImageBusy] = useState(false);
  const changeImage = async () => {
    if (imageBusy) return;
    try {
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [390, 470], quality: 0.6, base64: true });
      const a = res.canceled ? null : res.assets[0];
      if (!a?.base64) return;
      setImageBusy(true);
      await profileApi.setGuildImage(id, await shrinkImage(a.base64)); // 웹은 원본이 커서 줄여 올림 (2026-12-07)
      setNewImage(await profileApi.guildImage(id));
      snack('대표 사진을 바꿨어요', 'success');
    } catch {
      snack('사진을 올리지 못했어요. 2MB 이하 사진으로 다시 시도해 주세요.', 'error');
    } finally {
      setImageBusy(false);
    }
  };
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
      </Screen>
    );
  }

  if (!data.member) {
    const name = data.rec?.name ?? params.name;
    const count = data.rec?.memberCount ?? (params.count ? Number(params.count) : undefined);
    return (
      <Screen>
        <GuildDetailBody name={name} sub={fieldsText(data.profile?.fields) ?? undefined} imageUri={data.image} intro={data.profile?.intro}
          memberCount={count} bookmarked={saved} onBookmark={() => void toggleSave()} />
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
        sub={fieldsText(data.profile?.fields) ?? `길드장 ${guild.leader.nickname}`}
        imageUri={newImage ?? data.image}
        onChangeImage={isLeader ? () => void changeImage() : undefined}
        imageBusy={imageBusy}
        memberCount={guild.memberCount}
        boss={boss}
        intro={data.intro}
        onInvite={isLeader ? invite : undefined}
        bookmarked={saved}
        onBookmark={() => void toggleSave()}
        members={members}
        onChat={me.guildId === guild.id ? () => go('GuildChat') : undefined}
      />
      {data.partial && <PartialNotice message="길드원·보스 정보를 불러오지 못했어요" onRetry={reload} style={{ position: 'absolute', left: 20, right: 20, top: 112 }} />}
      {/* 길드장도 '운동 시작'으로 보스를 공략한다. 전에는 길드장에게 '친구 초대하기'만 있어 길드원이 없으면
          길드 화면에서 보스를 공략하러 갈 수 없었다 (2026-12-07). 친구 초대는 위쪽 초대 버튼(onInvite)에 그대로 있다. */}
      <BottomArea style={{ bottom: TAB_SPACE }}>
        <PrimaryButton label="운동 시작" to="WorkoutSelectCard" />
      </BottomArea>
      {/* 내 길드일 때만 아래 내비게이션 바 */}
      {me.guildId === guild.id && <TabBar active="guild" />}
    </Screen>
  );
}

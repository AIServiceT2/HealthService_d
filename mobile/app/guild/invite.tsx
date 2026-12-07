// 친구 초대 (시안 'GuildInvite'). 투명 팝업이라 뒤 화면이 그대로 보이고, 여기서는 어둡게 + 팝업만 그린다.
// 지금 쓸 수 있는 초대 코드 조회([추가] GET .../invitations/current) → 없으면 API-012 발급 (길드장만, 아니면 403). React Native Share로 보낸다.
// 초대 링크 API가 없어 링크 칸에는 초대 코드를 보여 주고, 복사 버튼은 공유로 대신한다.
// 친구에게 보내기 목록은 친구 목록·초대 보내기 API가 없어 같은 자리에 빈 상태 안내만 둔다.
// 2026-12-06: 버퍼링처럼 보이던 문제 → 화면 전환(fade)과 팝업 애니메이션이 겹치고, 코드를 받기 전 작은 로딩 칸이었다가
// 받은 뒤 팝업이 커지며 튀었다. 이제 아래에서 바로 밀려 올라오는 시트로 그리고, 코드 자리는 처음부터 같은 크기로 둔다.
import { Pressable, Share, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { HttpError } from '../../src/api/http';
import { api } from '../../src/auth/session';
import { useLoad } from '../../src/game/useLoad';
import { home } from '../../src/home/api';
import { ICON, Icon, PrimaryButton, Scrim, SecondaryButton, Tap, Txt, colors, useGo, PopIn, Spinner } from '../../src/ui/kit';
import { DICON, kstShort } from '../../src/guild/design';

export default function GuildInvite() {
  const router = useRouter();
  const go = useGo();
  const params = useLocalSearchParams<{ id?: string; name?: string }>();
  // 쓰던 코드가 아직 유효하면 그대로 보여 주고, 없을 때만 새로 발급한다 (전에는 열 때마다 발급해 코드가 바뀌었음, 2026-12-07).
  // id가 없으면 내 길드로 정한다.
  const { data, error, loading, reload } = useLoad(async () => {
    const guildId = params.id ?? (await api.me()).guildId;
    if (!guildId) throw new Error('가입한 길드가 없어요.');
    try {
      return { guildId, invitation: await home.inviteOrReuse(guildId) };
    } catch (e) {
      if (e instanceof HttpError && e.status === 403) throw new Error('길드장만 초대 코드를 만들 수 있어요.');
      throw e;
    }
  }, [params.id]);
  const name = params.name;
  const invitation = data?.invitation;

  const close = () => (router.canGoBack() ? router.back() : go('GuildHome', undefined, { replace: true }));
  const share = async () => {
    if (!invitation) return;
    const guildName = name ? `'${name}' 길드` : '우리 길드';
    await Share.share({ message: `전운시 ${guildName}에서 같이 주간 보스를 공략해요! 초대 코드: ${invitation.inviteCode}` }).catch(() => undefined);
  };

  return (
    <View style={{ flex: 1 }}>
      <PopIn kind="fade" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}><Scrim /></PopIn>
      <Pressable accessibilityLabel="닫기" onPress={close} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />

      {/* 초대 팝업 */}
      <PopIn kind="sheet"
        accessibilityViewIsModal
        accessibilityLabel="친구 초대"
        style={{
          position: 'absolute', left: 16, right: 16, bottom: 24, paddingTop: 48, paddingHorizontal: 20, paddingBottom: 24,
          borderRadius: 32, backgroundColor: colors.popup, borderWidth: 1, borderColor: colors.border, // 2026-12-07: 뒤가 비치지 않는 팝업 판
          shadowColor: '#000000', shadowOffset: { width: 0, height: -10 }, shadowOpacity: 0.5, shadowRadius: 20, elevation: 12,
        }}
      >
        {/* 위에 걸친 링크 아이콘 (시안: 72px, 4px 테두리) */}
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
          style={{ position: 'absolute', left: '50%', top: -36, marginLeft: -36, width: 72, height: 72, borderRadius: 999, backgroundColor: colors.surface2, borderWidth: 4, borderColor: colors.popup, alignItems: 'center', justifyContent: 'center' }}>
          <Icon d={DICON.link} size={28} color={colors.accent} />
        </View>
        <Tap onPress={close} label="닫기" style={{ position: 'absolute', right: 14, top: 14, width: 40, height: 40, borderRadius: 999, borderWidth: 1.5, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' }}>
          <Icon d={DICON.close} size={16} color="#FFFFFF" />
        </Tap>

        <View style={{ alignItems: 'center', gap: 8 }}>
          <Txt face="display" size={24} align="center" accessibilityRole="header">친구 초대</Txt>
          <Txt size={14} lh={1.5} color={colors.textSecondary} align="center">
            {name ? <Txt size={14} color={colors.accent}>{name}</Txt> : '우리'} 길드에서 함께{'\n'}주간 보스를 공략할 친구를 초대합니다
          </Txt>
        </View>

        {!invitation && !loading ? (
          <View style={{ marginTop: 20, gap: 12, alignItems: 'center' }}>
            <Txt size={14} align="center" accessibilityLiveRegion="polite">{error ?? '초대 코드를 만들지 못했어요.'}</Txt>
            <SecondaryButton label="다시 시도" onPress={reload} />
          </View>
        ) : (
          <>
            {/* 초대 코드 (시안의 초대 링크 칸) */}
            {/* 코드를 받기 전에도 같은 크기로 그려 팝업이 튀지 않게 한다 */}
            <View style={{ marginTop: 20, height: 52, paddingLeft: 16, paddingRight: 6, borderRadius: 14, backgroundColor: colors.surface2, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {invitation ? (
                <Txt w={700} size={17} ls={3} numberOfLines={1} accessibilityLabel={`초대 코드 ${invitation.inviteCode.split('').join(' ')}`} style={{ flex: 1, minWidth: 0 }}>
                  {invitation.inviteCode}
                </Txt>
              ) : (
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }} accessibilityLabel="초대 코드 만드는 중">
                  <Spinner size={18} />
                  <Txt size={14} color={colors.textTertiary}>초대 코드 만드는 중…</Txt>
                </View>
              )}
              <Tap onPress={share} label="초대 코드 공유" style={{ width: 44, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }}>
                <Icon d={DICON.copy} size={20} color="#FFFFFF" />
              </Tap>
            </View>
            <Txt size={13} color={colors.textSecondary} style={{ marginTop: 8 }}>
              {invitation ? <><Txt w={700} size={13} color="#FFFFFF">{kstShort(invitation.expiresAt)}</Txt>까지 쓸 수 있어요</> : ' '}
            </Txt>

            <Txt w={700} size={14} style={{ marginTop: 22 }}>친구에게 보내기</Txt>
            {/* TODO(API 없음): 친구 목록·초대 보내기 API (API-017 지인 목록은 길드원만 줌). 시안의 친구 2줄 자리에 안내만 보인다 */}
            <View accessibilityLabel="보낼 친구" style={{ marginTop: 14, height: 152, borderRadius: 18, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, gap: 4 }}>
              <Txt size={14} color={colors.textSecondary} align="center">아직 친구가 없어요</Txt>
              <Txt size={13} color={colors.textTertiary} align="center">아래 버튼으로 초대 코드를 공유해 주세요</Txt>
            </View>

            {/* 시안: 버튼이 왼쪽 정렬로 그려짐. 지금은 공유 시트로 초대 코드를 보낸다 */}
            <PrimaryButton label="초대 보내기" onPress={share} disabled={!invitation} style={{ marginTop: 22 }} />
          </>
        )}
      </PopIn>
    </View>
  );
}

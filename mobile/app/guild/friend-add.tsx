// 친구 추가 (시안 'FriendAdd'). 친구 API가 없어 검색·요청·수락은 동작하지 않는다.
// TODO(API 없음): 친구 검색·친구 코드·받은 요청·친구 요청 보내기 API → 내 친구 코드는 '—', 받은 요청은 빈 상태.
// '함께 운동한 사람'은 내 길드원(API-011)을 보여 준다. 추가 버튼은 친구 API가 없어 안내만 띄운다.
import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { BackButton, Icon, Screen, Tap, Txt, colors, familyOf } from '../../src/ui/kit';
import { DICON } from '../../src/guild/design';
import { UserAvatar } from '../../src/guild/UserAvatar';
import { useMyGuild } from '../../src/guild/useMyGuild';


const circleBtn = (s: number, bg: string) => ({ width: s, height: s, borderRadius: 999, backgroundColor: bg, alignItems: 'center' as const, justifyContent: 'center' as const });

/** 사람 한 줄: 동그라미 + 닉네임 + 설명 + 오른쪽 버튼 */
function PersonRow({ userId, name, sub, children }: { userId: string; name: string; sub: string; children: React.ReactNode }) {
  return (
    <View style={{ height: 60, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <UserAvatar userId={userId} name={name} size={40} />
      <View style={{ flexGrow: 1, flexShrink: 1, gap: 2 }}>
        <Txt w={700} size={14} numberOfLines={1}>{name}</Txt>
        <Txt size={13} color={colors.textSecondary}>{sub}</Txt>
      </View>
      {children}
    </View>
  );
}

function AddButton({ onPress }: { onPress: () => void }) {
  return (
    <Tap onPress={onPress} label="친구 추가" style={{ height: 34, paddingHorizontal: 14, borderRadius: 999, backgroundColor: colors.accent, justifyContent: 'center' }}>
      <Txt w={700} size={13} color={colors.onAccent}>추가</Txt>
    </Tap>
  );
}

export default function FriendAdd() {
  const { data, loading } = useMyGuild({ members: true, boss: false });
  const myId = data?.me.id;
  const guildName = data?.guild?.name;
  const others = (data?.members ?? []).filter((m) => m.userId !== myId).slice(0, 3);
  const [notice, setNotice] = useState<string | null>(null);
  const soon = () => setNotice('친구 기능은 준비 중이에요. 길드 초대 코드로 함께할 수 있어요.');

  return (
    <Screen>
      {/* 뒤로 */}
      <BackButton fallback="GuildHome" />{/* 2026-12-07 이시은 요청: 길드 만들기 화면으로는 보내지 않음 */}
      <Txt w={700} size={17} align="center" style={{ position: 'absolute', left: 72, right: 72, top: 60 }}>친구 추가</Txt>

      {/* 검색 */}
      <View style={{ position: 'absolute', left: 20, right: 20, top: 108, height: 46, paddingHorizontal: 14, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Icon d={DICON.search} size={20} color={colors.textTertiary} />
        <TextInput
          accessibilityLabel="닉네임 또는 친구 코드"
          placeholder="닉네임 또는 친구 코드로 찾기"
          placeholderTextColor="#757575"
          style={{ flexGrow: 1, flexShrink: 1, minWidth: 0, color: colors.text, fontFamily: familyOf('body', 400), fontSize: 15, paddingVertical: 0, paddingHorizontal: 2, outlineStyle: 'none' } as never}
        />
      </View>

      {/* 내 친구 코드 */}
      <View style={{ position: 'absolute', left: 20, right: 20, top: 170, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 14, borderWidth: 1.5, borderColor: colors.surface2, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ gap: 2 }}>
          <Txt size={13} color={colors.textSecondary}>내 친구 코드</Txt>
          <Txt face="display" size={17} ls={1}>—</Txt>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Tap onPress={soon} label="친구 코드 복사" style={circleBtn(40, colors.surface2)}><Icon d={DICON.copy} size={18} color="#FFFFFF" /></Tap>
          <Tap onPress={soon} label="QR 코드 보기" style={circleBtn(40, colors.surface2)}><Icon d={DICON.qr} size={18} color="#FFFFFF" /></Tap>
        </View>
      </View>

      {/* 받은 요청 */}
      <Txt w={700} size={15} style={{ position: 'absolute', left: 20, top: 262 }}>
        받은 요청
      </Txt>
      {/* 시안의 요청 1줄(60px) 자리에 빈 상태 */}
      <View style={{ position: 'absolute', left: 20, right: 20, top: 286, height: 60, justifyContent: 'center' }}>
        <Txt size={13} color={colors.textSecondary}>받은 친구 요청이 없어요</Txt>
      </View>

      {/* 함께 운동한 사람 */}
      <Txt w={700} size={15} style={{ position: 'absolute', left: 20, top: 366 }}>함께 운동한 사람</Txt>
      <Txt size={13} color={colors.textSecondary} style={{ position: 'absolute', left: 20, top: 390 }}>같은 길드에 있었던 사람을 추천합니다</Txt>
      <View style={{ position: 'absolute', left: 20, right: 20, top: 416 }}>
        {others.length > 0
          ? others.map((m) => (
            <PersonRow key={m.userId} userId={m.userId} name={m.nickname} sub={`${guildName ?? '같은'} 길드원${m.role === 'LEADER' ? ' · 길드장' : ''}`}>
              <AddButton onPress={soon} />
            </PersonRow>
          ))
          : (
            <View style={{ height: 60, justifyContent: 'center' }}>
              <Txt size={13} color={colors.textSecondary}>
                {loading && !data ? '불러오는 중' : data?.guild ? '함께 운동한 길드원이 아직 없어요' : '길드에 들어가면 길드원을 추천해 드려요'}
              </Txt>
            </View>
          )}
      </View>

      {notice && (
        <View pointerEvents="none" style={{ position: 'absolute', left: 20, right: 20, bottom: 40, alignItems: 'center' }}>
          <View style={{ paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.surface2 }}>
            <Txt size={13} align="center" accessibilityLiveRegion="polite">{notice}</Txt>
          </View>
        </View>
      )}
    </Screen>
  );
}

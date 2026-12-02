// 친구 추가 (시안 'FriendAdd'). 친구 API가 없어 시안 그대로 (TODO: 값 미정 — 검색·요청·수락 동작 없음)
import { TextInput, View } from 'react-native';
import { BackButton, ICON, Icon, Screen, Tap, Txt, colors, familyOf } from '../../src/ui/kit';
import { DICON } from '../../src/guild/design';


const circleBtn = (s: number, bg: string) => ({ width: s, height: s, borderRadius: 999, backgroundColor: bg, alignItems: 'center' as const, justifyContent: 'center' as const });

/** 사람 한 줄: 동그라미 + 닉네임 + 설명 + 오른쪽 버튼 */
function PersonRow({ avatar, sub, children }: { avatar: string; sub: string; children: React.ReactNode }) {
  return (
    <View style={{ height: 60, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ width: 40, height: 40, borderRadius: 999, backgroundColor: avatar }} />
      <View style={{ flexGrow: 1, flexShrink: 1, gap: 2 }}>
        <Txt w={700} size={14}>[닉네임]</Txt>{/* TODO: 값 미정 */}
        <Txt size={13} color={colors.textSecondary}>{sub}</Txt>
      </View>
      {children}
    </View>
  );
}

function AddButton() {
  return (
    <Tap style={{ height: 34, paddingHorizontal: 14, borderRadius: 999, backgroundColor: colors.accent, justifyContent: 'center' }}>
      <Txt w={700} size={13} color={colors.onAccent}>추가</Txt>
    </Tap>
  );
}

export default function FriendAdd() {
  return (
    <Screen>
      {/* 뒤로 */}
      <BackButton fallback="GuildCreate" />
      <Txt w={700} size={17} align="center" style={{ position: 'absolute', left: 0, right: 0, top: 60 }}>친구 추가</Txt>

      {/* 검색 */}
      <View style={{ position: 'absolute', left: 20, right: 20, top: 108, height: 46, paddingHorizontal: 14, borderRadius: 12, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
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
          <Txt face="display" size={17} ls={1}>[친구 코드]</Txt>{/* TODO: 값 미정 */}
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Tap label="친구 코드 복사" style={circleBtn(40, colors.surface2)}><Icon d={DICON.copy} size={18} color="#FFFFFF" /></Tap>
          <Tap label="QR 코드 보기" style={circleBtn(40, colors.surface2)}><Icon d={DICON.qr} size={18} color="#FFFFFF" /></Tap>
        </View>
      </View>

      {/* 받은 요청 */}
      <Txt w={700} size={15} style={{ position: 'absolute', left: 20, top: 262 }}>
        받은 요청 <Txt w={700} size={15} color={colors.accent}>1</Txt>
      </Txt>
      <View style={{ position: 'absolute', left: 20, right: 20, top: 286 }}>
        <PersonRow avatar="#8E8E93" sub="LV.[N] · 하체 [N]">{/* TODO: 값 미정 */}
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <Tap label="거절" style={circleBtn(34, colors.surface2)}><Icon d={DICON.close} size={16} color="#FFFFFF" /></Tap>
            <Tap label="수락" style={circleBtn(34, colors.accent)}><Icon d={ICON.check} size={16} color="#000000" /></Tap>
          </View>
        </PersonRow>
      </View>

      {/* 함께 운동한 사람 */}
      <Txt w={700} size={15} style={{ position: 'absolute', left: 20, top: 366 }}>함께 운동한 사람</Txt>
      <Txt size={13} color={colors.textSecondary} style={{ position: 'absolute', left: 20, top: 390 }}>같은 길드에 있었던 사람을 추천합니다</Txt>
      <View style={{ position: 'absolute', left: 20, right: 20, top: 416 }}>
        <PersonRow avatar="#636366" sub="하체 불패 길드원"><AddButton /></PersonRow>
        <PersonRow avatar="#AEAEB2" sub="하체 불패 길드원">
          <View style={{ height: 34, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.surface2 }}>
            <Txt w={600} size={13} color={colors.textTertiary} style={{ lineHeight: 34 }}>요청됨</Txt>
          </View>
        </PersonRow>
        <PersonRow avatar="#48484A" sub="LV.[N] · 코어 [N]"><AddButton /></PersonRow>{/* TODO: 값 미정 */}
      </View>
    </Screen>
  );
}

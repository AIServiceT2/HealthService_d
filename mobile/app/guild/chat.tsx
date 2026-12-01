// 길드 채팅 (시안 없음, 2026-11-24 추가 요청). 길드 홈·주간 레이드와 같은 모양(상단 바·surface 말풍선·라임 강조)으로 그렸다.
// TODO: 채팅 API 없음 — 화면만 (mvp-scope.md 제외 표에 '길드 채팅'이 있어 팀 확인 필요)
// 메시지는 이 화면 안의 상태로만 두고, 길드 이름·인원만 API-005·010으로 읽는다.
import { useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton, Icon, Tap, Txt, colors, familyOf } from '../../src/ui/kit';
import { DICON } from '../../src/guild/design';
import { useMyGuild } from '../../src/guild/useMyGuild';

type Msg =
  | { id: string; kind: 'date'; text: string }
  | { id: string; kind: 'system'; text: string }
  | { id: string; kind: 'other'; sender: string; name: string; avatar: string; text: string; time: string }
  | { id: string; kind: 'me'; text: string; time: string };

// 예시 메시지 ([닉네임]은 TODO: 값 미정 — 채팅 API 없음)
const SEED: Msg[] = [
  { id: 'd1', kind: 'date', text: '오늘' },
  { id: 'm1', kind: 'other', sender: 'a', name: '[닉네임]', avatar: '#8E8E93', text: '오늘 스쿼트 30회 끝냈어요. 보스 체력 꽤 줄었네요', time: '오전 9:12' },
  { id: 's1', kind: 'system', text: '[닉네임]님이 스쿼트 30회로 보스에게 피해를 줬습니다' },
  { id: 'm2', kind: 'other', sender: 'b', name: '[닉네임]', avatar: '#636366', text: '저도 퇴근하고 바로 할게요', time: '오후 12:40' },
  { id: 'm3', kind: 'other', sender: 'b', name: '[닉네임]', avatar: '#636366', text: '이번 주 안에 같이 잡아 봐요!', time: '오후 12:41' },
  { id: 'm4', kind: 'me', text: '좋아요! 저는 저녁에 한 세트 하겠습니다', time: '오후 1:05' },
  { id: 's2', kind: 'system', text: '[닉네임]님이 길드에 가입했습니다' },
  { id: 'm5', kind: 'other', sender: 'a', name: '[닉네임]', avatar: '#8E8E93', text: '환영합니다. 무릎이 발끝을 넘지 않게만 조심하면 인정 잘 돼요', time: '오후 2:18' },
];

/** '오후 3:05' */
function nowLabel(d = new Date()) {
  const h = d.getHours();
  return `${h < 12 ? '오전' : '오후'} ${h % 12 === 0 ? 12 : h % 12}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const TIME_STYLE = { marginBottom: 2 } as const;

export default function GuildChat() {
  const insets = useSafeAreaInsets();
  const { data } = useMyGuild({ boss: false });
  const guild = data?.guild;
  const [messages, setMessages] = useState<Msg[]>(SEED);
  const [draft, setDraft] = useState('');
  const list = useRef<ComponentRef<typeof ScrollView>>(null);

  const canSend = draft.trim().length > 0;
  const send = () => {
    const text = draft.trim();
    if (!text) return;
    setMessages((m) => [...m, { id: `me${Date.now()}`, kind: 'me', text, time: nowLabel() }]);
    setDraft('');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {/* 상단 바 */}
      <View style={{ height: 104, borderBottomWidth: 1, borderBottomColor: colors.surface }}>
        <BackButton fallback="GuildHome" />
        <View style={{ position: 'absolute', left: 76, right: 76, top: 50, alignItems: 'center', gap: 2 }}>
          <Txt w={600} size={17} accessibilityRole="header" numberOfLines={1}>{guild?.name ?? '[길드 이름]'}</Txt>
          <Txt size={12} color={colors.textTertiary}>길드원 {guild?.memberCount ?? '[N]'}명</Txt>
        </View>
      </View>

      {/* 메시지 목록 */}
      <ScrollView
        ref={list}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12, gap: 6 }}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
      >
        {messages.map((m, i) => {
          const prev = messages[i - 1];
          if (m.kind === 'date') {
            return (
              <View key={m.id} style={{ alignItems: 'center', marginVertical: 8 }}>
                <View style={{ height: 26, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.surface, justifyContent: 'center' }}>
                  <Txt size={12} color={colors.textSecondary}>{m.text}</Txt>
                </View>
              </View>
            );
          }
          if (m.kind === 'system') {
            return (
              <View key={m.id} style={{ alignItems: 'center', marginVertical: 10 }}>
                <View style={{ maxWidth: 320, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.accentTint, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Icon d={DICON.trophy} size={13} color={colors.accent} />
                  <Txt size={12} color={colors.accentLight} style={{ flexShrink: 1 }}>{m.text}</Txt>
                </View>
              </View>
            );
          }
          if (m.kind === 'me') {
            const grouped = prev?.kind === 'me';
            return (
              <View key={m.id} style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'flex-end', gap: 6, marginTop: grouped ? 0 : 8 }}>
                <Txt size={11} color={colors.textTertiary} style={TIME_STYLE}>{m.time}</Txt>
                <View style={{ maxWidth: 250, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 18, borderTopRightRadius: 6, backgroundColor: colors.accent }}>
                  <Txt size={14} color={colors.onAccent} style={{ lineHeight: 21 }}>{m.text}</Txt>
                </View>
              </View>
            );
          }
          // 같은 사람이 이어 보내면 아바타·닉네임을 한 번만 보인다
          const grouped = prev?.kind === 'other' && prev.sender === m.sender;
          return (
            <View key={m.id} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: grouped ? 0 : 8 }}>
              {grouped
                ? <View style={{ width: 28 }} />
                : <View accessibilityElementsHidden style={{ width: 28, height: 28, borderRadius: 999, backgroundColor: m.avatar }} />}
              <View style={{ flex: 1, gap: 4 }}>
                {!grouped && <Txt size={12} color={colors.textSecondary}>{m.name}</Txt>}
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
                  <View style={{ maxWidth: 230, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 18, borderTopLeftRadius: 6, backgroundColor: colors.surface }}>
                    <Txt size={14} style={{ lineHeight: 21 }}>{m.text}</Txt>
                  </View>
                  <Txt size={11} color={colors.textTertiary} style={TIME_STYLE}>{m.time}</Txt>
                </View>
              </View>
            </View>
          );
        })}
      </ScrollView>

      {/* 입력 줄 */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingTop: 10, paddingBottom: Math.max(insets.bottom, 12) + 4, borderTopWidth: 1, borderTopColor: colors.surface, backgroundColor: colors.bg }}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="메시지 보내기"
          placeholderTextColor={colors.textDisabled}
          accessibilityLabel="메시지 입력"
          returnKeyType="send"
          onSubmitEditing={send}
          blurOnSubmit={false}
          maxLength={500}
          style={{
            flex: 1, height: 46, paddingHorizontal: 18, paddingVertical: 0, borderRadius: 23, backgroundColor: colors.surface,
            color: colors.text, fontFamily: familyOf('body', 400), fontSize: 14, outlineStyle: 'none',
          } as never}
        />
        <Tap onPress={send} disabled={!canSend} label="보내기"
          style={{ width: 44, height: 44, borderRadius: 999, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', opacity: canSend ? 1 : 0.4 }}>
          <Icon d={DICON.send} size={22} color={colors.onAccent} />
        </Tap>
      </View>
    </KeyboardAvoidingView>
  );
}

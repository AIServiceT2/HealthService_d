// 길드 채팅 (시안 없음, 2026-11-24 추가 요청). 길드 홈·주간 레이드와 같은 모양(상단 바·surface 말풍선·라임 강조)으로 그렸다.
// API-005·010(내 길드 이름·인원) + API-072 목록 · API-073 보내기 · API-074 숨기기 (src/guild/api.ts).
// - 처음: 최근 메시지. 위로 끝까지 올리면 cursor로 더 이전 메시지를 붙인다.
// - 화면을 보고 있는 동안 몇 초마다 after(마지막 messageId)로 새 메시지를 받는다. 화면을 떠나면 멈춘다.
// - 보내기: 말풍선을 먼저 그리고(보내는 중) clientMessageId를 붙여 보낸다. 실패하면 같은 id로 다시 보낸다 (서버가 중복을 막음).
// - 내 글을 길게 누르면 확인 후 숨긴다 (본인 TEXT만, API-074).
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HttpError } from '../../src/api/http';
import { errorMessage } from '../../src/game/useLoad';
import { exerciseName, uuidV4 } from '../../src/game/rules';
import { BackButton, EmptyState, ErrorState, Icon, Loading, PrimaryButton, Tap, Txt, colors, familyOf } from '../../src/ui/kit';
import { AVATAR_FILLS, DICON } from '../../src/guild/design';
import { guildChat, type ChatMessage } from '../../src/guild/api';
import { useMyGuild } from '../../src/guild/useMyGuild';

const POLL_MS = 4000; // 새 메시지 확인 간격
const PAGE = 30;
const BODY_MAX = 300; // API-073: 앞뒤 공백을 뺀 1~300자

/** 보내는 중이거나 보내지 못한 내 메시지 (서버에 아직 없음) */
type Pending = { clientId: string; body: string; status: 'sending' | 'failed'; at: number };

type Row =
  | { key: string; kind: 'date'; text: string }
  | { key: string; kind: 'system'; text: string; muted?: boolean }
  | { key: string; kind: 'other'; senderId: string; name: string; text: string; time: string; deleted: boolean }
  | { key: string; kind: 'me'; text: string; time: string; deleted: boolean; messageId?: string; pending?: Pending };

// ── 시간 (KST 기준으로 묶고 표시) ────────────────────────────────────────
const KST_MS = 9 * 60 * 60 * 1000;
const kst = (ms: number) => new Date(ms + KST_MS);
const dayKey = (ms: number) => kst(ms).toISOString().slice(0, 10);
/** '오후 3:05' */
function timeLabel(ms: number) {
  const d = kst(ms);
  const h = d.getUTCHours();
  return `${h < 12 ? '오전' : '오후'} ${h % 12 === 0 ? 12 : h % 12}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}
/** '오늘' · '어제' · '12월 1일' (해가 다르면 '2025년 12월 1일') */
function dayLabel(ms: number) {
  const now = Date.now();
  const key = dayKey(ms);
  if (key === dayKey(now)) return '오늘';
  if (key === dayKey(now - 86400000)) return '어제';
  const d = kst(ms);
  const md = `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`;
  return d.getUTCFullYear() === kst(now).getUTCFullYear() ? md : `${d.getUTCFullYear()}년 ${md}`;
}

/** 같은 사람은 늘 같은 아바타 색 (사진 API가 없어 회색 단계 중 하나) */
function fillOf(userId: string) {
  let h = 0;
  for (let i = 0; i < userId.length; i += 1) h = (h * 31 + userId.charCodeAt(i)) >>> 0;
  return AVATAR_FILLS[h % AVATAR_FILLS.length];
}

/** 서버 알림 문구 (payload 필드는 guild_chat/service.py) */
function noticeText(m: ChatMessage) {
  if (m.deleted) return '숨긴 알림이에요';
  const p = m.payload ?? {};
  if (m.type === 'WORKOUT_DONE') {
    const who = m.sender?.nickname ?? '길드원';
    const ex = typeof p.exerciseCode === 'string' ? exerciseName(p.exerciseCode) : '운동';
    const hits = typeof p.hitCount === 'number' ? ` ${p.hitCount}타로` : '으로';
    const target = p.targetType === 'BOSS' ? '보스를' : p.targetType === 'DUNGEON' ? '던전을' : '';
    return `${who}님이 ${ex}${hits} ${target ? `${target} ` : ''}공격했습니다`;
  }
  if (m.type === 'BOSS_DEFEATED') return '이번 주 보스를 쓰러뜨렸습니다!';
  if (m.type === 'BOSS_WEEK_STARTED') return '새 주간 보스가 나타났습니다';
  return m.body ?? '';
}

/** 서버 메시지를 messageId로 합치고 오래된 → 최근 순으로 둔다 */
function merge(list: ChatMessage[], add: ChatMessage[]) {
  const map = new Map(list.map((m) => [m.messageId, m]));
  for (const m of add) map.set(m.messageId, m);
  return [...map.values()].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
}

const TIME_STYLE = { marginBottom: 2 } as const;

export default function GuildChat() {
  const insets = useSafeAreaInsets();
  const { data, error: guildError, errorKind: guildErrorKind, loading: guildLoading, reload: reloadGuild } = useMyGuild({ boss: false });
  const guild = data?.guild ?? null;
  const guildId = guild?.id ?? null;
  const myId = data?.me.id ?? null;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pending, setPending] = useState<Pending[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [olderCursor, setOlderCursor] = useState<string | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [draft, setDraft] = useState('');
  const [confirm, setConfirm] = useState<string | null>(null); // 숨길 messageId
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  const msgsRef = useRef<ChatMessage[]>([]);
  msgsRef.current = messages;
  const polling = useRef(false);
  // 스크롤 위치: 아래 근처면 새 메시지가 올 때 끝으로 내리고, 이전 메시지를 붙일 때는 보던 자리를 지킨다
  const nearBottom = useRef(true);
  const offsetY = useRef(0);
  const contentH = useRef(0);
  const prepend = useRef<{ height: number; offset: number } | null>(null);
  // 처음 그릴 때는 맨 위(0)에서 시작해 끝으로 내려가므로, 내려간 뒤에만 '이전 메시지 불러오기'를 켠다
  const armed = useRef(false);
  const armTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pollCount = useRef(0);

  // 처음 불러오기 (최근 PAGE개)
  const loadLatest = useCallback(async () => {
    if (!guildId) return;
    setLoadError(null);
    try {
      const page = await guildChat.list(guildId, { limit: PAGE });
      setMessages((m) => merge(m, page.items));
      setOlderCursor(page.nextCursor);
      nearBottom.current = true;
      armed.current = false;
      setLoaded(true);
    } catch (e) {
      setLoadError(errorMessage(e, '메시지를 불러오지 못했어요.'));
    }
  }, [guildId]);

  useEffect(() => {
    setMessages([]); setPending([]); setLoaded(false); setOlderCursor(null);
    void loadLatest();
  }, [loadLatest]);

  // 새 메시지 받기: 마지막 메시지 뒤(after)를 hasMoreAfter가 false가 될 때까지
  const pollNew = useCallback(async () => {
    if (!guildId || polling.current) return;
    polling.current = true;
    try {
      for (let i = 0; i < 5; i += 1) {
        const last = msgsRef.current[msgsRef.current.length - 1];
        let page;
        try {
          page = await guildChat.list(guildId, last ? { after: last.messageId, limit: 50 } : { limit: PAGE });
        } catch (e) {
          // after 메시지를 못 찾으면(400) 최근 목록으로 다시 맞춘다
          if (last && e instanceof HttpError && e.status === 400) page = await guildChat.list(guildId, { limit: PAGE });
          else throw e;
        }
        if (page.items.length > 0) setMessages((m) => merge(m, page.items));
        msgsRef.current = merge(msgsRef.current, page.items);
        if (!page.hasMoreAfter || page.items.length === 0) break;
      }
      // 다른 길드원이 지운 메시지는 after로 오지 않아, 세 번에 한 번 최근 메시지를 다시 받아 맞춘다
      pollCount.current += 1;
      if (pollCount.current % 3 === 0) {
        const latest = await guildChat.list(guildId, { limit: PAGE });
        setMessages((m) => merge(m, latest.items));
      }
    } catch {
      // 잠깐 끊긴 것은 다음 주기에 다시 받는다
    } finally {
      polling.current = false;
    }
  }, [guildId]);

  // 이 화면을 보고 있을 때만 주기적으로 확인
  useFocusEffect(useCallback(() => {
    if (!guildId || !loaded) return undefined;
    void pollNew();
    const timer = setInterval(() => { void pollNew(); }, POLL_MS);
    return () => clearInterval(timer);
  }, [guildId, loaded, pollNew]));

  // 이전 메시지 (맨 위에 닿았을 때)
  const loadOlder = useCallback(async () => {
    if (!guildId || !olderCursor || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const page = await guildChat.list(guildId, { cursor: olderCursor, limit: PAGE });
      prepend.current = { height: contentH.current, offset: offsetY.current };
      setMessages((m) => merge(m, page.items));
      setOlderCursor(page.nextCursor);
    } catch (e) {
      setNotice(errorMessage(e, '이전 메시지를 불러오지 못했어요.'));
    } finally {
      setLoadingOlder(false);
    }
  }, [guildId, olderCursor, loadingOlder]);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    offsetY.current = contentOffset.y;
    nearBottom.current = contentSize.height - (contentOffset.y + layoutMeasurement.height) < 80;
    if (armed.current && contentOffset.y < 40) void loadOlder();
  };
  const onContentSizeChange = (_w: number, h: number) => {
    const p = prepend.current;
    contentH.current = h;
    if (p) {
      prepend.current = null;
      list.current?.scrollTo({ y: p.offset + (h - p.height), animated: false });
    } else if (nearBottom.current) {
      list.current?.scrollToEnd({ animated: armed.current });
    }
    if (!armed.current) {
      if (armTimer.current) clearTimeout(armTimer.current);
      armTimer.current = setTimeout(() => { armed.current = true; }, 800);
    }
  };

  // 보내기 (pending.clientId = clientMessageId. 다시 보내도 같은 id)
  const deliver = useCallback(async (item: Pending) => {
    if (!guildId) return;
    setPending((p) => p.map((x) => (x.clientId === item.clientId ? { ...x, status: 'sending' } : x)));
    try {
      const saved = await guildChat.send(guildId, item.clientId, item.body);
      msgsRef.current = merge(msgsRef.current, [saved]);
      setMessages((m) => merge(m, [saved]));
      setPending((p) => p.filter((x) => x.clientId !== item.clientId));
    } catch (e) {
      setPending((p) => p.map((x) => (x.clientId === item.clientId ? { ...x, status: 'failed' } : x)));
      if (e instanceof HttpError && e.status === 400) setNotice('메시지는 1~300자로 보낼 수 있어요.');
    }
  }, [guildId]);

  const canSend = !!guildId && loaded && draft.trim().length > 0;
  const send = () => {
    const body = draft.trim();
    if (!canSend || !body) return;
    const item: Pending = { clientId: uuidV4(), body: body.slice(0, BODY_MAX), status: 'sending', at: Date.now() };
    setPending((p) => [...p, item]);
    setDraft('');
    nearBottom.current = true;
    void deliver(item);
  };
  const discard = (clientId: string) => setPending((p) => p.filter((x) => x.clientId !== clientId));

  // 숨기기 (API-074)
  const hide = async () => {
    if (!guildId || !confirm || deleting) return;
    setDeleting(true);
    try {
      await guildChat.remove(guildId, confirm);
      const id = confirm;
      setMessages((m) => m.map((x) => (x.messageId === id ? { ...x, deleted: true, body: null } : x)));
      setConfirm(null);
    } catch (e) {
      setConfirm(null);
      setNotice(errorMessage(e, '메시지를 지우지 못했어요.'));
    } finally {
      setDeleting(false);
    }
  };

  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(null), 3000);
    return () => clearTimeout(t);
  }, [notice]);

  // 화면 줄 만들기 (날짜 구분 + 알림 + 말풍선)
  const rows = useMemo(() => {
    const out: Row[] = [];
    let lastDay = '';
    const pushDay = (ms: number) => {
      const k = dayKey(ms);
      if (k !== lastDay) { lastDay = k; out.push({ key: `d${k}`, kind: 'date', text: dayLabel(ms) }); }
    };
    for (const m of messages) {
      const ms = Date.parse(m.createdAt);
      pushDay(ms);
      if (m.type !== 'TEXT') { out.push({ key: m.messageId, kind: 'system', text: noticeText(m), muted: m.deleted }); continue; }
      const text = m.deleted ? '삭제된 메시지예요' : (m.body ?? '');
      if (m.sender && m.sender.userId === myId) {
        out.push({ key: m.messageId, kind: 'me', text, time: timeLabel(ms), deleted: m.deleted, messageId: m.messageId });
      } else {
        out.push({ key: m.messageId, kind: 'other', senderId: m.sender?.userId ?? '', name: m.sender?.nickname ?? '알 수 없음', text, time: timeLabel(ms), deleted: m.deleted });
      }
    }
    for (const p of pending) {
      pushDay(p.at);
      out.push({ key: p.clientId, kind: 'me', text: p.body, time: timeLabel(p.at), deleted: false, pending: p });
    }
    return out;
  }, [messages, pending, myId]);

  // ── 길드가 없거나 길드 정보를 못 읽음 ──
  const header = (
    <View style={{ height: 104, borderBottomWidth: 1, borderBottomColor: colors.border }}>
      <BackButton fallback="GuildHome" />
      <View style={{ position: 'absolute', left: 76, right: 76, top: 50, alignItems: 'center', gap: 2 }}>
        <Txt w={600} size={17} accessibilityRole="header" numberOfLines={1}>{guild?.name ?? '길드 채팅'}</Txt>
        {guild && <Txt size={12} color={colors.textTertiary}>길드원 {guild.memberCount}명</Txt>}
      </View>
    </View>
  );
  if (!data || !guild) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        {!data
          ? (guildLoading ? <Loading /> : <ErrorState message={guildError ?? '길드 정보를 불러오지 못했어요'} kind={guildErrorKind} onRetry={reloadGuild} />)
          : <EmptyState message={'아직 가입한 길드가 없어요.\n길드에 들어가면 길드원과 채팅할 수 있어요.'}
              action={<PrimaryButton label="길드 만들기" to="GuildCreate" style={{ marginTop: 8 }} />} />}
      </View>
    );
  }

  const target = confirm ? messages.find((m) => m.messageId === confirm) : null;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {header}

      {/* 메시지 목록 */}
      {!loaded ? (
        <View style={{ flex: 1 }}>
          {loadError ? <ErrorState message={loadError} onRetry={() => { void loadLatest(); }} /> : <Loading label="메시지 불러오는 중" />}
        </View>
      ) : rows.length === 0 ? (
        <View style={{ flex: 1 }}>
          <EmptyState message={'아직 메시지가 없어요.\n길드원에게 첫 인사를 남겨 보세요.'} />
        </View>
      ) : (
        <ScrollView
          ref={list}
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12, gap: 6 }}
          keyboardShouldPersistTaps="handled"
          onScroll={onScroll}
          scrollEventThrottle={100}
          onContentSizeChange={onContentSizeChange}
        >
          {olderCursor ? (
            <Tap onPress={() => { void loadOlder(); }} disabled={loadingOlder} label="이전 메시지 불러오기" style={{ height: 28, alignItems: 'center', justifyContent: 'center' }}>
              <Txt size={12} color={colors.textTertiary}>{loadingOlder ? '이전 메시지 불러오는 중' : '이전 메시지 보기'}</Txt>
            </Tap>
          ) : null}
          {rows.map((m, i) => {
            const prev = rows[i - 1];
            if (m.kind === 'date') {
              return (
                <View key={m.key} style={{ alignItems: 'center', marginVertical: 8 }}>
                  <View style={{ height: 26, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, justifyContent: 'center' }}>
                    <Txt size={12} color={colors.textSecondary}>{m.text}</Txt>
                  </View>
                </View>
              );
            }
            if (m.kind === 'system') {
              return (
                <View key={m.key} style={{ alignItems: 'center', marginVertical: 10 }}>
                  <View style={{ maxWidth: 320, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, backgroundColor: m.muted ? colors.surface : '#000000', borderWidth: m.muted ? 0 : 1, borderColor: colors.accent, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    {!m.muted && <Icon d={DICON.trophy} size={13} color={colors.accent} />}
                    <Txt size={12} color={m.muted ? colors.textTertiary : colors.accentLight} style={{ flexShrink: 1 }}>{m.text}</Txt>
                  </View>
                </View>
              );
            }
            if (m.kind === 'me') {
              const grouped = prev?.kind === 'me';
              const p = m.pending;
              const canHide = !!m.messageId && !m.deleted;
              return (
                <View key={m.key} style={{ marginTop: grouped ? 0 : 8, alignItems: 'flex-end', gap: 4 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'flex-end', gap: 6 }}>
                    <Txt size={11} color={p?.status === 'failed' ? colors.warning : colors.textTertiary} style={TIME_STYLE}>
                      {p ? (p.status === 'sending' ? '보내는 중' : '전송 실패') : m.time}
                    </Txt>
                    <Pressable
                      disabled={!canHide}
                      onLongPress={canHide ? () => setConfirm(m.messageId!) : undefined}
                      delayLongPress={400}
                      accessibilityLabel={m.deleted ? '삭제된 메시지' : `내 메시지: ${m.text}`}
                      accessibilityHint={canHide ? '길게 누르면 메시지를 지울 수 있어요' : undefined}
                      accessibilityActions={canHide ? [{ name: 'longpress', label: '메시지 지우기' }] : undefined}
                      onAccessibilityAction={canHide ? () => setConfirm(m.messageId!) : undefined}
                      style={{
                        maxWidth: 250, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 18, borderTopRightRadius: 6,
                        backgroundColor: m.deleted ? colors.surface : colors.accent, opacity: p ? 0.6 : 1,
                      }}
                    >
                      <Txt size={14} color={m.deleted ? colors.textTertiary : colors.onAccent} style={{ lineHeight: 21 }}>{m.text}</Txt>
                    </Pressable>
                  </View>
                  {p?.status === 'failed' && (
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      <Tap onPress={() => discard(p.clientId)} label="보내지 않은 메시지 지우기"
                        style={{ height: 28, paddingHorizontal: 10, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, justifyContent: 'center' }}>
                        <Txt size={12} color={colors.textSecondary}>지우기</Txt>
                      </Tap>
                      <Tap onPress={() => { void deliver(p); }} label="메시지 다시 보내기"
                        style={{ height: 28, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1, borderColor: colors.accent, justifyContent: 'center' }}>
                        <Txt w={600} size={12} color={colors.accent}>다시 보내기</Txt>
                      </Tap>
                    </View>
                  )}
                </View>
              );
            }
            // 같은 사람이 이어 보내면 아바타·닉네임을 한 번만 보인다
            const grouped = prev?.kind === 'other' && prev.senderId === m.senderId;
            return (
              <View key={m.key} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: grouped ? 0 : 8 }}>
                {grouped
                  ? <View style={{ width: 28 }} />
                  : <View accessibilityElementsHidden style={{ width: 28, height: 28, borderRadius: 999, backgroundColor: fillOf(m.senderId) }} />}
                <View style={{ flex: 1, gap: 4 }}>
                  {!grouped && <Txt size={12} color={colors.textSecondary}>{m.name}</Txt>}
                  <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
                    <View style={{ maxWidth: 230, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 18, borderTopLeftRadius: 6, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
                      <Txt size={14} color={m.deleted ? colors.textTertiary : colors.text} style={{ lineHeight: 21 }}>{m.text}</Txt>
                    </View>
                    <Txt size={11} color={colors.textTertiary} style={TIME_STYLE}>{m.time}</Txt>
                  </View>
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}

      {/* 잠깐 보이는 안내 */}
      {notice && (
        <View pointerEvents="none" style={{ alignItems: 'center', paddingBottom: 6 }}>
          <View style={{ paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.surface2 }}>
            <Txt size={12} accessibilityLiveRegion="polite">{notice}</Txt>
          </View>
        </View>
      )}

      {/* 입력 줄 */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingTop: 10, paddingBottom: Math.max(insets.bottom, 12) + 4, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg }}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="메시지 보내기"
          placeholderTextColor={colors.textDisabled}
          accessibilityLabel="메시지 입력"
          returnKeyType="send"
          onSubmitEditing={send}
          blurOnSubmit={false}
          maxLength={BODY_MAX}
          style={{
            flex: 1, height: 46, paddingHorizontal: 18, paddingVertical: 0, borderRadius: 23, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
            color: colors.text, fontFamily: familyOf('body', 400), fontSize: 14, outlineStyle: 'none',
          } as never}
        />
        <Tap onPress={send} disabled={!canSend} label="보내기"
          style={{ width: 44, height: 44, borderRadius: 999, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', opacity: canSend ? 1 : 0.4 }}>
          <Icon d={DICON.send} size={22} color={colors.onAccent} />
        </Tap>
      </View>

      {/* 지우기 확인 (Alert는 웹에서 뜨지 않아 화면 안에 그린다) */}
      {confirm && (
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
          <Pressable accessibilityLabel="닫기" onPress={() => !deleting && setConfirm(null)}
            style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: colors.scrim }} />
          <View accessibilityViewIsModal style={{ position: 'absolute', left: 20, right: 20, bottom: Math.max(insets.bottom, 12) + 20, padding: 20, borderRadius: 24, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 8 }}>
            <Txt w={700} size={17} accessibilityRole="header">메시지를 지울까요?</Txt>
            {target?.body ? <Txt size={14} numberOfLines={2}>“{target.body}”</Txt> : null}
            <Txt size={13} color={colors.textSecondary}>길드원에게는 ‘삭제된 메시지예요’로 보여요.</Txt>
            <View style={{ marginTop: 12, flexDirection: 'row', gap: 10 }}>
              <Tap onPress={() => setConfirm(null)} disabled={deleting} label="취소" style={{ flex: 1, height: 48, borderRadius: 999, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' }}>
                <Txt w={700} size={15}>취소</Txt>
              </Tap>
              <Tap onPress={() => { void hide(); }} disabled={deleting} label="지우기" style={{ flex: 1, height: 48, borderRadius: 999, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', opacity: deleting ? 0.5 : 1 }}>
                <Txt w={700} size={15} color={colors.onAccent}>{deleting ? '지우는 중' : '지우기'}</Txt>
              </Tap>
            </View>
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

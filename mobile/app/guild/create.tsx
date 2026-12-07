// 길드 만들기 1/3·2/3·3/3 (시안 'GuildCreate', 'GuildCreate2', 'GuildCreate3'를 한 화면의 단계로). API-009·010·046
// API-009는 이름만 받는다. 분야(여러 개)·공개 설정·길드 소개는 만든 뒤 길드 프로필 API([추가] PUT /guilds/{id}/profile)로 저장한다 (2026-12-07).
// 함께할 친구는 받을 곳이 없어 안내만 둔다 (TODO: 친구 목록 API 없음).
// 길드 활동은 길드 채팅의 '운동 완료' 알림(API-072 WORKOUT_DONE)에서 읽는다. 평균 스쿼트·친구 목록은 API가 없어 빈 상태로 둔다.
// 친구는 만든 뒤 초대 코드(API-012)로 부른다.
import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { HttpError } from '../../src/api/http';
import type { GuildBoss } from '../../src/api/game';
import { game } from '../../src/auth/session';
import { errorMessage } from '../../src/game/useLoad';
import { home, type Guild } from '../../src/home/api';
import { useLoad } from '../../src/game/useLoad';
import { exerciseName } from '../../src/game/rules';
import { guildChat } from '../../src/guild/api';
import { GUILD_FIELDS, fieldsText, profileApi, type GuildFieldCode } from '../../src/profile/api';
import { snack } from '../../src/ui/snack';
import { UserAvatar } from '../../src/guild/UserAvatar';
import { BackButton, BottomArea, Gradient, Icon, PrimaryButton, Screen, Tap, Txt, colors, familyOf, useGo } from '../../src/ui/kit';
import { BackTap, DICON, bossDaysLeft, kstShort } from '../../src/guild/design';

const NAME_MIN = 2;
const NAME_MAX = 20; // API-009: 앞뒤 공백을 뺀 2~20자


type Created = { guildId: string; guild: Guild | null; boss: GuildBoss | null };

export default function GuildCreate() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState('');
  // 분야는 여러 개 고를 수 있다 (2026-12-07). 하나는 꼭 남긴다
  const [fields, setFields] = useState<GuildFieldCode[]>(['LOWER']);
  const toggleField = (code: GuildFieldCode) => setFields((cur) => {
    if (cur.includes(code)) return cur.length > 1 ? cur.filter((c) => c !== code) : cur;
    return GUILD_FIELDS.map((f) => f.code).filter((c) => c === code || cur.includes(c));
  });
  const [open, setOpen] = useState(true);
  const [intro, setIntro] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<Created | null>(null);

  const trimmed = name.trim();
  const nameOk = trimmed.length >= NAME_MIN && trimmed.length <= NAME_MAX;

  const create = async () => {
    if (busy || !nameOk) return;
    setBusy(true); setError(null);
    try {
      const res = await home.createGuild(trimmed);
      // 길드는 이미 만들어졌으므로 프로필 저장이 실패해도 다음 단계로 간다 (길드 상세에서 다시 저장할 수 있음)
      await profileApi.saveGuildProfile(res.guildId, { fields, intro: intro.trim() || null, isPublic: open })
        .catch(() => snack('분야·소개를 저장하지 못했어요. 길드 화면에서 다시 저장해 주세요.', 'error'));
      const [guild, boss] = await Promise.all([home.guild(res.guildId).catch(() => null), game.guildBoss(res.guildId).catch(() => null)]);
      setCreated({ guildId: res.guildId, guild, boss });
      setStep(3);
    } catch (e) {
      if (e instanceof HttpError && e.status === 409) setError('이미 길드에 소속돼 있어요. 길드는 하나만 가입할 수 있어요.');
      else setError(errorMessage(e, '길드를 만들지 못했어요.'));
    } finally {
      setBusy(false);
    }
  };

  if (step === 3 && created) return <Step3 name={created.guild?.name ?? trimmed} fields={fields} open={open} intro={intro.trim()} {...created} />;
  if (step === 2) {
    return (
      <Step2 name={trimmed} fields={fields} toggleField={toggleField} open={open} setOpen={setOpen} intro={intro} setIntro={setIntro}
        error={error} busy={busy} onBack={() => { setError(null); setStep(1); }} onCreate={create} />
    );
  }

  // ── 1/3 길드 이름 ──
  const tooLong = trimmed.length > NAME_MAX;
  return (
    <Screen>
      <BackButton />
      <StepTitle step={1} />

      {/* 길드 이름 */}
      <View style={{ position: 'absolute', left: 20, right: 20, top: 108, gap: 10 }}>
        <Txt w={700} size={14} nativeID="guildNameLabel">길드 이름</Txt>
        <TextInput
          value={name}
          onChangeText={setName}
          maxLength={NAME_MAX + 4}
          autoFocus
          placeholder="2~20자"
          placeholderTextColor={colors.textDisabled}
          accessibilityLabel="길드 이름"
          accessibilityLabelledBy="guildNameLabel"
          returnKeyType="next"
          onSubmitEditing={() => nameOk && setStep(2)}
          style={{
            height: 46, paddingLeft: 20, paddingRight: 72, paddingVertical: 0, borderRadius: 999, borderWidth: 1.5, borderColor: tooLong ? colors.warning : colors.borderStrong,
            backgroundColor: 'transparent', color: '#FFFFFF', fontFamily: familyOf('body', 400), fontSize: 14,
          }}
        />
      </View>
      {/* 글자 수 (입력칸 안 오른쪽). 넘치면 입력칸 아래에 안내 */}
      <Txt size={13} color={tooLong ? colors.warning : colors.textTertiary} pointerEvents="none"
        style={{ position: 'absolute', right: 40, top: 152 }}>
        {trimmed.length}/{NAME_MAX}
      </Txt>
      {tooLong && (
        <Txt size={13} color={colors.warning} accessibilityLiveRegion="polite" style={{ position: 'absolute', left: 40, top: 180 }}>
          길드 이름은 {NAME_MAX}자까지예요
        </Txt>
      )}

      {/* 고른 친구 (점선 칸) — TODO(API 없음): 친구 목록·고르기 API. 고른 친구가 없다는 안내만 */}
      <View accessibilityLabel="고른 친구" style={{ position: 'absolute', left: 20, right: 20, top: 200, height: 64, borderRadius: 999, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.borderStrong, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
        <Txt size={13} color={colors.textTertiary}>고른 친구가 없어요</Txt>
      </View>

      {/* 함께할 친구 */}
      <Txt w={700} size={14} style={{ position: 'absolute', left: 20, top: 288 }}>함께할 친구</Txt>
      <Tap to="FriendAdd" style={{ position: 'absolute', right: 12, top: 276, height: 44, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Icon d={DICON.userAdd} size={16} color={colors.accent} />
        <Txt w={700} size={13} color={colors.accent}>친구 추가</Txt>
      </Tap>
      {/* TODO(API 없음): 친구 목록 API. 시안의 친구 줄 자리에 안내만 보인다 */}
      <View accessibilityLabel="함께할 친구" style={{ position: 'absolute', left: 20, right: 20, top: 318, height: 120, borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, gap: 4 }}>
        <Txt size={14} color={colors.textSecondary} align="center">아직 친구가 없어요</Txt>
        <Txt size={13} color={colors.textTertiary} align="center">길드를 만든 뒤 초대 코드로 친구를 부를 수 있어요</Txt>
      </View>

      {/* 아래 어둡게 */}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 150 }}>
        <Gradient stops={[[0, '#000000', 0], [0.45, '#000000', 1], [1, '#000000', 1]]} />
      </View>
      <BottomArea>
        <PrimaryButton label="다음" onPress={() => setStep(2)} disabled={!nameOk} />
      </BottomArea>
    </Screen>
  );
}

/** 상단 바 제목 + 단계 표시 */
function StepTitle({ step }: { step: 1 | 2 }) {
  return (
    <>
      <Txt w={700} size={17} align="center" accessibilityRole="header" style={{ position: 'absolute', left: 72, right: 72, top: 60 }}>길드 만들기</Txt>
      <Txt w={700} size={17} accessibilityLabel={`3단계 중 ${step}단계`} style={{ position: 'absolute', right: 20, top: 60 }}>
        {step}<Txt w={700} size={17} color={colors.textDisabled}>/3</Txt>
      </Txt>
    </>
  );
}

// ── 2/3 분야·공개 설정·소개 ──
function Step2({ name, fields, toggleField, open, setOpen, intro, setIntro, error, busy, onBack, onCreate }: {
  name: string; fields: GuildFieldCode[]; toggleField: (f: GuildFieldCode) => void; open: boolean; setOpen: (o: boolean) => void;
  intro: string; setIntro: (t: string) => void; error: string | null; busy: boolean; onBack: () => void; onCreate: () => void;
}) {
  return (
    <Screen>
      <BackTap onPress={onBack} />
      <StepTitle step={2} />

      {/* 길드원 원 */}
      <View style={{ position: 'absolute', left: 95, top: 116, width: 200, height: 200, borderRadius: 999, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.borderStrong }} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: 104, alignItems: 'center' }}>
        <View style={{ height: 28, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, justifyContent: 'center' }}>
          <Txt size={13} style={{ lineHeight: 26 }}>{name}</Txt>
        </View>
      </View>
      {/* TODO: 친구 목록 API 없음 — 시안 모양만 */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: 178, flexDirection: 'row', justifyContent: 'center' }}>
        {[colors.accent, '#8E8E93', '#AEAEB2'].map((c, i) => (
          <View key={c} style={{ width: 52, height: 52, borderRadius: 999, backgroundColor: c, borderWidth: 2, borderColor: '#000000', marginLeft: i === 0 ? 0 : -14 }} />
        ))}
      </View>
      <Tap onPress={onBack} label="친구 더 추가" style={{ position: 'absolute', left: 252, top: 262, width: 52, height: 48, borderRadius: 999, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
        <Icon d={DICON.plus} size={22} color="#000000" />
      </Tap>

      {/* 아래 시트 */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: 352, bottom: 0, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }} />
      <View style={{ position: 'absolute', left: 20, right: 20, top: 380, gap: 22 }}>
        <View style={{ gap: 12 }}>
          <Txt w={700} size={14}>분야 <Txt size={13} color={colors.textTertiary}>여러 개 고를 수 있어요</Txt></Txt>
          <View accessibilityLabel="길드 분야" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {GUILD_FIELDS.map(({ code, label }) => {
              const on = fields.includes(code);
              return (
                <Tap key={code} onPress={() => toggleField(code)} label={`${label}${on ? ', 선택됨' : ''}`} style={{
                  height: 44, paddingHorizontal: 18, borderRadius: 999, justifyContent: 'center',
                  ...(on ? { borderWidth: 2, borderColor: colors.accent, backgroundColor: colors.surface2 } : { borderWidth: 1.5, borderColor: colors.border }),
                }}>
                  <Txt w={700} size={14}>{label}</Txt>
                </Tap>
              );
            })}
          </View>
        </View>
        <View style={{ gap: 12 }}>
          <Txt w={700} size={14}>공개 설정</Txt>
          <View accessibilityLabel="공개 설정" style={{ height: 52, padding: 4, borderRadius: 999, backgroundColor: '#000000', flexDirection: 'row' }}>
            {([[true, '공개'], [false, '초대한 사람만']] as const).map(([v, label]) => (
              <Tap key={label} onPress={() => setOpen(v)} label={label}
                style={{ flex: 1, borderRadius: 999, backgroundColor: open === v ? colors.surface2 : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                <Txt w={open === v ? 700 : 600} size={14} color={open === v ? colors.text : colors.textSecondary}>{label}</Txt>
              </Tap>
            ))}
          </View>
        </View>
        <View style={{ gap: 12 }}>
          <Txt w={700} size={14}>길드 소개</Txt>
          <TextInput
            value={intro}
            onChangeText={setIntro}
            maxLength={60}
            placeholder="한 줄로 소개해 주십시오"
            placeholderTextColor="#757575"
            accessibilityLabel="길드 소개"
            style={{
              height: 46, paddingHorizontal: 20, paddingVertical: 0, borderRadius: 999, borderWidth: 1.5, borderColor: colors.border,
              backgroundColor: '#000000', color: '#FFFFFF', fontFamily: familyOf('body', 400), fontSize: 14,
            }}
          />
        </View>
        {error && <Txt size={13} color={colors.warning} accessibilityLiveRegion="polite">{error}</Txt>}
      </View>

      <BottomArea>
        <PrimaryButton label="길드 만들기" onPress={onCreate} loading={busy} />
      </BottomArea>
    </Screen>
  );
}

// ── 3/3 만들어진 뒤 ──
function Step3({ name, fields, open, intro, guildId, guild, boss }: Created & { name: string; fields: GuildFieldCode[]; open: boolean; intro: string }) {
  const go = useGo();
  const memberCount = guild?.memberCount;
  // 2026-12-06: 크기·위치가 제각각인 거품 4개 → 한눈에 읽히는 카드로. 가장 중요한 '이번 주 피해'를 크게, 나머지는 같은 크기 2칸.
  // 평균 스쿼트는 API가 없어 '—'만 보여서 뺐다 (TODO(API 없음): 길드 평균 스쿼트).
  const days = boss ? bossDaysLeft(boss) : null;
  // 길드 활동: 채팅의 '운동 완료' 알림 최근 3개 (API-072 WORKOUT_DONE, 오래된 → 최근 순이라 뒤집는다)
  const activity = useLoad(async () => {
    const page = await guildChat.list(guildId, { limit: 50 });
    return page.items.filter((m) => m.type === 'WORKOUT_DONE' && !m.deleted).reverse().slice(0, 3);
  }, [guildId]);
  const feed = activity.data ?? [];

  return (
    <Screen>
      {/* 상단 바 */}
      <Tap to="HomeMenu" params={{ from: 'guild' }} label="메뉴 열기" style={{ position: 'absolute', left: 12, top: 48, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
        <Icon d={DICON.menu} size={22} color="#FFFFFF" />
      </Tap>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 56, alignItems: 'center' }}>
        {/* 누르면 만든 길드 홈으로 */}
        <Tap to="GuildHome" replace label="길드 보기"
          style={{ height: 30, paddingHorizontal: 14, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, justifyContent: 'center' }}>
          <Txt size={13} accessibilityRole="alert" style={{ lineHeight: 30 }}>
            길드가 만들어졌습니다{memberCount !== undefined ? ` · 길드원 ${memberCount}명` : ''}
          </Txt>
        </Tap>
      </View>
      <View style={{ position: 'absolute', right: 20, top: 56, width: 32, height: 32, borderRadius: 999, backgroundColor: colors.accent }} />

      {/* 이번 주 피해 (가장 크게) */}
      <View accessible accessibilityLabel={`이번 주 길드 피해 ${boss ? boss.guildTotalDamage : '정보 없음'}`}
        style={{ position: 'absolute', left: 20, right: 20, top: 104, height: 120, paddingHorizontal: 20, paddingVertical: 18, borderRadius: 22, backgroundColor: colors.accent, justifyContent: 'space-between' }}>
        <Txt w={700} size={14} color="#000000">이번 주 피해</Txt>
        <Txt face="display" size={40} color="#000000" numberOfLines={1}>{boss ? boss.guildTotalDamage.toLocaleString() : '—'}</Txt>
      </View>
      {/* 길드원 · 보스 마감 (같은 크기 2칸) */}
      <View style={{ position: 'absolute', left: 20, right: 20, top: 236, height: 92, flexDirection: 'row', gap: 12 }}>
        {([
          ['길드원', memberCount != null ? String(memberCount) : '—', '명'],
          ['보스 마감', days != null ? (days <= 1 ? '오늘' : `D-${days - 1}`) : '—', days != null && days > 1 ? `${days}일 남음` : ''],
        ] as const).map(([k, v, unit]) => (
          <View key={k} accessible accessibilityLabel={`${k} ${v}${unit}`}
            style={{ flex: 1, paddingHorizontal: 16, paddingVertical: 14, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, justifyContent: 'space-between' }}>
            <Txt w={600} size={13} color={colors.textSecondary}>{k}</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
              <Txt face="display" size={28}>{v}</Txt>
              {unit ? <Txt w={600} size={13} color={colors.textSecondary}>{unit}</Txt> : null}
            </View>
          </View>
        ))}
      </View>

      {/* 길드 이름 · 한 줄 소개 (태그가 아니라 문장으로) · 분야와 공개 설정 */}
      <View style={{ position: 'absolute', left: 20, right: 20, top: 344, gap: 4 }}>
        <Txt face="display" size={20} numberOfLines={1}>{name}</Txt>
        {intro ? <Txt size={14} lh={1.45} numberOfLines={2}>{intro}</Txt> : null}
        <Txt size={13} color={colors.textTertiary}>{fieldsText(fields)} · {open ? '공개 길드' : '초대한 사람만'}</Txt>
      </View>

      {/* 길드 활동 */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: 452, bottom: 0, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: '#0E0E0F' }} />
      <Txt w={700} size={17} accessibilityRole="header" style={{ position: 'absolute', left: 20, top: 474 }}>길드 활동</Txt>
      <View style={{ position: 'absolute', left: 20, right: 20, top: 510, gap: 10 }}>
        {feed.length === 0 ? (
          <View style={{ height: 96, borderRadius: 18, borderWidth: 1.5, borderColor: colors.surface2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 }}>
            <Txt size={14} color={colors.textSecondary} align="center">
              {activity.loading ? '길드 활동 불러오는 중' : activity.error ? '길드 활동을 불러오지 못했어요' : '아직 길드 활동이 없어요'}
            </Txt>
          </View>
        ) : feed.map((m) => {
          const p = m.payload ?? {};
          const hits = typeof p.hitCount === 'number' ? p.hitCount : null;
          return (
            <View key={m.messageId} style={{ paddingVertical: 14, paddingHorizontal: 16, borderRadius: 18, borderWidth: 1.5, borderColor: colors.surface2, gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  {m.sender
                    ? <UserAvatar userId={m.sender.userId} name={m.sender.nickname} size={28} border="#000000" />
                    : <View style={{ width: 32, height: 32, borderRadius: 999, backgroundColor: colors.surface2, borderWidth: 2, borderColor: '#000000' }} />}
                  <View style={{ height: 24, paddingHorizontal: 10, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, justifyContent: 'center' }}>
                    <Txt size={13} style={{ lineHeight: 24 }}>{typeof p.exerciseCode === 'string' ? exerciseName(p.exerciseCode) : '운동'}</Txt>
                  </View>
                </View>
                <Txt face="display" size={18}>{hits != null ? `+${hits}` : '—'}</Txt>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Txt size={13} color={colors.textSecondary}>
                  <Txt w={700} size={13} color="#FFFFFF">{m.sender?.nickname ?? '길드원'}</Txt> 님이 공격했습니다
                </Txt>
                <Txt size={13} color={colors.textSecondary}>{kstShort(m.createdAt)}</Txt>
              </View>
            </View>
          );
        })}
      </View>

      {/* 친구 초대 버튼 */}
      <Tap onPress={() => go('GuildInvite', { id: guildId, name })} label="친구 초대" style={{
        position: 'absolute', right: 20, bottom: 48, width: 50, height: 50, borderRadius: 999, backgroundColor: colors.accent,
        alignItems: 'center', justifyContent: 'center',
        shadowColor: '#000000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.5, shadowRadius: 10, elevation: 8,
      }}>
        <Icon d={DICON.plus} size={24} color="#000000" />
      </Tap>
    </Screen>
  );
}

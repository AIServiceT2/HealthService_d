// 캐릭터 정보 (시안 design 2/screens/CharacterStats.html · 02 홈 · F-01 캐릭터 성장 조회). API-005·007·044
// 경험치는 확정(confirmed)과 24시간 확정 대기(pending)를 나눠 보여 주고, 확정 대기를 확정에 더해 표시하지 않는다 (DESIGN.md 4절, backlog US-04).
// 2026-12-02: 능력치 4칸(상체·하체·코어·지구력)은 서버 능력치 축이 미정이라 '—'만 보여 미완성처럼 보였다.
// → 실제 데이터가 있는 '운동 요약'(API-029 내 제출 목록: 완료한 운동·인정 횟수, API-007 확정 경험치)으로 바꿨다. 능력치 축이 정해지면 다시 넣는다.
// 아이템이 0개면 빈 칸 4개 대신 안내 카드 + 운동 시작 버튼을 보여 준다.
import { RefreshControl, ScrollView, View, useWindowDimensions } from 'react-native';
import { api, game } from '../../src/auth/session';
import { skillName } from '../../src/game/rules';
import { useLoad } from '../../src/game/useLoad';
import { home, type InventoryItem } from '../../src/home/api';
import { BOX, LOCK, TONE_COLOR, abs, avatarImg, kstShort } from '../../src/home/design';
import { BackButton, ErrorState, FRAME, Icon, Img, Loading, Tap, Txt, colors } from '../../src/ui/kit';

const SUMMARY_LIMIT = 50; // API-029 한 번에 받을 수 있는 최대 개수 (API.md 공통 규칙)

const SKILL = 'M17.168 4.945a1 1 0 1 1 1.664 1.11l-2 3a1 1 0 0 1-.636.425L14 9.92v3.775l1.285-.128a1.5 1.5 0 0 1 1.64 1.659l-.43 3.885a1 1 0 0 1-1.99-.22l.364-3.273-3.062.307-.284 1.993a2 2 0 0 1-.317.826l-1.874 2.812a1 1 0 1 1-1.664-1.11l1.874-2.811.458-3.207.002-3.707-.901.18-1.769 2.655a1 1 0 1 1-1.664-1.11l1.885-2.828a1.5 1.5 0 0 1 .954-.638l6.89-1.378zM13 5a1 1 0 1 0-2 0 1 1 0 0 0 2 0m2 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0';

export default function CharacterStats() {
  const { height } = useWindowDimensions();
  const { data, error, loading, reload } = useLoad(async () => {
    const [me, character, items, subs] = await Promise.all([
      api.me(), game.myCharacter(), home.inventory().catch(() => null as InventoryItem[] | null),
      game.mySubmissions(SUMMARY_LIMIT).catch(() => null),
    ]);
    return { me, character, items, subs };
  }, []);

  const items = data?.items;
  const locked = items?.filter((i) => i.status === 'LOCKED') ?? [];
  const nextUnlock = locked.map((i) => i.unlockAt).sort()[0];
  const slots = items?.length ? Math.max(4, items.length) : 0;
  const itemRows = Math.max(1, Math.ceil(slots / 4));
  const contentH = Math.max(height, FRAME.height, 520 + itemRows * 76 + 120);
  // 운동 요약: 보상까지 끝난(REWARDED) 운동만 센다
  const done = data?.subs?.items.filter((x) => x.status === 'REWARDED') ?? [];
  const more = !!data?.subs?.nextCursor;
  const reps = done.reduce((n, x) => n + x.countedReps, 0);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ height: contentH }} bounces={false}
      refreshControl={<RefreshControl refreshing={!!data && loading} onRefresh={reload} tintColor={colors.accent} />}>
      <BackButton />
      <Txt w={700} size={17} align="center" accessibilityRole="header" style={abs({ left: 72, right: 72, top: 58 })}>캐릭터 정보</Txt>

      {!data && loading && <View style={abs({ left: 0, right: 0, top: 108, height: 400 })}><Loading /></View>}
      {!data && !loading && (
        <View style={abs({ left: 0, right: 0, top: 108, height: 400 })}>
          <ErrorState message={error ?? '캐릭터 정보를 불러오지 못했어요'} onRetry={reload} />
        </View>
      )}

      {data && (() => {
        const { me, character } = data;
        const { confirmed, pending } = character.exp;
        const total = confirmed + pending;
        return (
          <>
            {/* 캐릭터 카드 */}
            <View style={abs({ left: 20, right: 20, top: 108, height: 188, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' })}>
              <View accessible accessibilityLabel="내 캐릭터" style={abs({ left: 8, bottom: 0 })}>
                <Img src={avatarImg(character.avatarId)} style={{ width: 120, height: 176 }} />
              </View>
              <View style={abs({ left: 140, right: 16, top: 22, gap: 6 })}>
                <Txt face="display" size={20} numberOfLines={1}>{me.nickname}</Txt>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Txt w={800} size={13}>LV.{character.level}</Txt>
                  {/* 막대 전체 = 확정 + 확정 대기. 레벨업 기준 경험치는 서버에 없어 비율로만 그린다 */}
                  <View accessibilityLabel={`경험치 확정 ${confirmed}, 확정 대기 ${pending}`} style={{ flexGrow: 1, height: 16, borderRadius: 4, borderWidth: 1.5, borderColor: '#000000', backgroundColor: '#3A3A3C', overflow: 'hidden' }}>
                    {total > 0 && <View style={abs({ left: 0, top: 0, bottom: 0, width: '100%', backgroundColor: '#E5E5EA' })} />}
                    {total > 0 && <View style={abs({ left: 0, top: 0, bottom: 0, width: `${(confirmed / total) * 100}%`, backgroundColor: '#34C759' })} />}
                    <View style={abs({ left: 0, right: 0, top: 0, height: '40%', backgroundColor: 'rgba(255, 255, 255, 0.22)' })} />
                  </View>
                </View>
                <Txt size={13} color={colors.textSecondary}>
                  {pending > 0 ? `+${pending.toLocaleString()} 경험치는 24시간 뒤 확정` : `경험치 ${confirmed.toLocaleString()} 확정`}
                </Txt>
                <View style={{ marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ width: 36, height: 36, borderRadius: 999, borderWidth: 1.5, borderColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon d={SKILL} size={18} color={colors.accent} />
                  </View>
                  <View>
                    <Txt size={13} color={colors.textSecondary}>스킬</Txt>
                    <Txt w={700} size={14}>{skillName('SQUAT')}</Txt>
                  </View>
                </View>
              </View>
            </View>

            {/* 운동 요약 (API-029·007) */}
            <Txt w={700} size={14} accessibilityRole="header" style={abs({ left: 20, top: 324 })}>운동 요약</Txt>
            <View style={abs({ left: 20, right: 20, top: 354, flexDirection: 'row', gap: 10 })}>
              {([
                ['완료한 운동', data.subs ? `${done.length}${more ? '+' : ''}회` : '—'],
                ['인정 횟수', data.subs ? `${reps.toLocaleString()}${more ? '+' : ''}` : '—'],
                ['확정 경험치', confirmed.toLocaleString()],
              ] as const).map(([k, v], i) => (
                <View key={k} accessible accessibilityLabel={`${k} ${v}`} style={{ flex: 1, paddingVertical: 14, paddingHorizontal: 12, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: i === 0 && done.length > 0 ? colors.accent : colors.border, gap: 6 }}>
                  <Txt size={12} color={colors.textSecondary}>{k}</Txt>
                  <Txt face="display" size={20} color={i === 0 && done.length > 0 ? colors.accent : colors.text} numberOfLines={1}>{v}</Txt>
                </View>
              ))}
            </View>
            {data.subs === null && (
              <Txt size={12} color={TONE_COLOR.danger} style={abs({ left: 20, right: 20, top: 440 })}>운동 기록을 불러오지 못했어요. 아래로 당겨 다시 불러오세요.</Txt>
            )}

            {/* 최근 얻은 아이템 (API-044) */}
            <View style={abs({ left: 20, right: 20, top: 470, gap: 12 })}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <Txt w={700} size={14} accessibilityRole="header">최근 얻은 아이템</Txt>
                {!!items?.length && <Txt size={13} color={colors.textSecondary}>24시간 뒤 사용 가능</Txt>}
              </View>
              {items === null ? (
                <Txt size={13} color={TONE_COLOR.danger}>아이템을 불러오지 못했어요. 아래로 당겨 다시 불러오세요.</Txt>
              ) : items && items.length === 0 ? (
                // 빈 칸 4개 대신 안내 카드 + 운동 시작
                <View style={{ padding: 20, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', gap: 8 }}>
                  <View style={{ width: 48, height: 48, borderRadius: 999, borderWidth: 1.5, borderColor: colors.accent, alignItems: 'center', justifyContent: 'center', marginBottom: 4 }}>
                    <Icon d={BOX} size={22} color={colors.accent} />
                  </View>
                  <Txt w={700} size={15} align="center">아직 얻은 아이템이 없어요</Txt>
                  <Txt size={13} color={colors.textSecondary} align="center" lh={1.5}>운동을 끝내고 보상이 지급되면 여기에 모여요.{'\n'}얻은 아이템은 24시간 뒤부터 쓸 수 있어요.</Txt>
                  <Tap to="WorkoutSelectCard" label="운동 시작하기" style={{ marginTop: 8, height: 44, paddingHorizontal: 22, borderRadius: 999, backgroundColor: colors.accent, justifyContent: 'center' }}>
                    <Txt w={700} size={14} color={colors.onAccent}>운동 시작하기</Txt>
                  </Tap>
                </View>
              ) : (
                <>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                    {Array.from({ length: slots }, (_, i) => {
                      const it = items?.[i];
                      const isLocked = it?.status === 'LOCKED';
                      return (
                        <View key={it?.itemId ?? `empty-${i}`} accessible={!!it}
                          accessibilityLabel={it ? (isLocked ? `잠긴 아이템, ${kstShort(it.unlockAt)}부터 사용 가능` : '사용 가능한 아이템') : undefined}
                          style={{ width: 64, height: 64, borderRadius: 14, borderWidth: 1.5, borderColor: it ? (isLocked ? colors.accentDark : colors.border) : colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
                          {it && (
                            <>
                              <Icon d={BOX} size={22} color={isLocked ? colors.accent : colors.text} />
                              {isLocked && (
                                <View style={abs({ right: -4, top: -4, width: 20, height: 20, borderRadius: 999, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' })}>
                                  <Icon d={LOCK} size={11} color="#FFFFFF" />
                                </View>
                              )}
                            </>
                          )}
                        </View>
                      );
                    })}
                  </View>
                  {locked.length > 0 && nextUnlock && (
                    <Txt size={13} color={colors.textSecondary}>잠긴 아이템 {locked.length}개 · {kstShort(nextUnlock)}부터 차례로 풀려요</Txt>
                  )}
                </>
              )}
            </View>
          </>
        );
      })()}
    </ScrollView>
  );
}

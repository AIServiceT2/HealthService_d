// 캐릭터 정보 (시안 design 2/screens/CharacterStats.html · 02 홈 · F-01 캐릭터 성장 조회). API-005·007·044
// 경험치는 확정(confirmed)과 24시간 확정 대기(pending)를 나눠 보여 주고, 확정 대기를 확정에 더해 표시하지 않는다 (DESIGN.md 4절, backlog US-04).
// 2026-12-02: 능력치 4칸(상체·하체·코어·지구력)은 서버 능력치 축이 미정이라 '—'만 보여 미완성처럼 보였다.
// → 실제 데이터가 있는 '운동 요약'(API-029 내 제출 목록: 완료한 운동·인정 횟수, API-007 확정 경험치)으로 바꿨다. 능력치 축이 정해지면 다시 넣는다.
// 아이템이 0개면 빈 칸 4개 대신 안내 카드 + 운동 시작 버튼을 보여 준다.
// 2026-12-06 이시은 요청(참고 이미지 4: 캐릭터 소개 화면): 위쪽 라임 큰 카드에 캐릭터를 크게, 오른쪽에 세로로 큰 이름,
// 아래 알약 탭(개요·아이템), 개요에는 '스킬'과 큰 스킬 이름, 운동 요약은 동그라미 3개로 보여 준다. 아래 내비게이션 바의 '내 정보' 탭.
import { EXERCISE_CATALOG } from '../../src/workout/catalog';
import { useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { api, game } from '../../src/auth/session';
import { skillName } from '../../src/game/rules';
import { useLoad } from '../../src/game/useLoad';
import { home, type InventoryItem } from '../../src/home/api';
import { ProfileAvatar } from '../../src/home/ProfileAvatar';
import { BOX, LOCK, TONE_COLOR, abs, heroImg, kstShort } from '../../src/home/design';
import { ErrorState, ICON, Icon, Img, Loading, Tap, Txt, colors, useGo } from '../../src/ui/kit';
import { TAB_SPACE, TabBar } from '../../src/ui/TabBar';

const SUMMARY_LIMIT = 50; // API-029 한 번에 받을 수 있는 최대 개수 (API.md 공통 규칙)


const HERO_H = 430;
const HERO_W = 366; // 390 - 좌우 12
const STAR = 'M10.92 2.868a1.25 1.25 0 0 1 2.16 0l2.795 4.798 5.428 1.176a1.25 1.25 0 0 1 .667 2.054l-3.7 4.141.56 5.525a1.25 1.25 0 0 1-1.748 1.27L12 19.592l-5.082 2.24a1.25 1.25 0 0 1-1.748-1.27l.56-5.525-3.7-4.14a1.25 1.25 0 0 1 .667-2.055l5.428-1.176z'; // MingCute star_fill
const FLAME = 'm11.514 2.142-1.26-.755-.24 1.449C9.632 5.124 8.069 7.25 6.345 8.744 2.97 11.67 2.231 14.85 3.276 17.475c1 2.512 3.538 4.232 6.114 4.519l.596.066c-1.474-.901-2.42-3.006-2.09-4.579.326-1.546 1.438-2.994 3.574-4.33l1.077-.672.402 1.205c.237.712.647 1.284 1.064 1.865.2.28.403.563.589.864.643 1.045.813 2.207.398 3.36-.378 1.048-1.001 1.872-1.86 2.329l.97-.108c2.418-.269 4.193-1.096 5.346-2.479C20.599 18.144 21 16.379 21 14.5c0-1.75-.719-3.554-1.567-5.055-.994-1.758-2.291-3.218-3.707-4.633-.245.49-.226.688-.73 1.475a8.146 8.146 0 0 0-3.482-4.145'; // MingCute fire_fill (장식)

type Tab = 'overview' | 'items';

export default function CharacterStats() {
  const router = useRouter();
  const go = useGo();
  const [tab, setTab] = useState<Tab>('overview');
  const { data, error, errorKind, loading, reload } = useLoad(async () => {
    const [me, character, items, subs] = await Promise.all([
      api.me(), game.myCharacter(), home.inventory().catch(() => null as InventoryItem[] | null),
      game.mySubmissions(SUMMARY_LIMIT).catch(() => null),
    ]);
    return { me, character, items, subs };
  }, [], { key: 'character' });

  const items = data?.items;
  const locked = items?.filter((i) => i.status === 'LOCKED') ?? [];
  const nextUnlock = locked.map((i) => i.unlockAt).sort()[0];
  const slots = items?.length ? Math.max(4, items.length) : 0;
  // 운동 요약: 보상까지 끝난(REWARDED) 운동만 센다
  const done = data?.subs?.items.filter((x) => x.status === 'REWARDED') ?? [];
  const more = !!data?.subs?.nextCursor;
  const reps = done.reduce((n, x) => n + x.countedReps, 0);
  const back = () => (router.canGoBack() ? router.back() : go('Home', undefined, { replace: true }));

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: TAB_SPACE + 24 }}
        refreshControl={<RefreshControl refreshing={!!data && loading} onRefresh={reload} tintColor={colors.accent} />}>
        {/* 위쪽 라임 카드 */}
        <View style={{ marginHorizontal: 12, marginTop: 12, height: HERO_H, borderRadius: 36, backgroundColor: colors.accent, overflow: 'hidden' }}>
          {/* 배경 장식: 큰 불꽃 무늬 */}
          <View pointerEvents="none" style={abs({ left: -40, top: 90, opacity: 0.12 })}>
            <Icon d={FLAME} size={300} color="#000000" />
          </View>

          {/* 세로로 큰 이름 (참고 이미지의 'TRACER') */}
          {data && (() => {
            const name = data.me.nickname;
            const L = HERO_H - 70;
            const fs = Math.min(64, Math.floor(L / Math.max(1, [...name].length) / 1.02));
            return (
              <View pointerEvents="none" style={abs({ left: HERO_W - 46 - L / 2, top: 36 + (HERO_H - 36) / 2 - 40, width: L, height: 80, alignItems: 'flex-start', justifyContent: 'center', transform: [{ rotate: '90deg' }] })}>
                <Txt w={700} size={fs} ls={1} color="#000000" numberOfLines={1}>{name}</Txt>
              </View>
            );
          })()}

          {/* 캐릭터 크게 */}
          {data && (
            <View accessible accessibilityLabel="내 캐릭터" style={abs({ left: 40, bottom: 0 })}>
              <Img src={heroImg(data.character.avatarId)} style={{ width: 220, height: 322 }} />
            </View>
          )}

          {/* 뒤로 (흰 둥근 네모) */}
          <Tap label="뒤로" onPress={back} style={abs({ left: 18, top: 36, width: 44, height: 44, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' })}>
            <Icon d={ICON.back} size={20} color="#000000" />
          </Tap>

          {/* 레벨 (참고 이미지의 Difficulty ★★) */}
          {data && (
            <View accessible accessibilityLabel={`레벨 ${data.character.level}`} style={abs({ left: 22, bottom: 24, gap: 4 })}>
              <Txt size={13} color="rgba(0, 0, 0, 0.6)">레벨</Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {Array.from({ length: Math.min(5, Math.max(1, data.character.level)) }, (_, i) => <Icon key={i} d={STAR} size={20} color="#000000" />)}
                <Txt w={700} size={16} color="#000000">LV.{data.character.level}</Txt>
              </View>
            </View>
          )}

          {/* 프로필 사진 (연필로 바꾸기) */}
          {data && (
            <View style={abs({ right: 18, bottom: 22 })}>
              <ProfileAvatar userId={data.me.id} avatarId={data.character.avatarId} size={52} editable />
            </View>
          )}

          {!data && (
            <View style={abs({ left: 0, right: 0, top: 90, bottom: 0 })}>
              {loading ? <Loading /> : <ErrorState message={error ?? '캐릭터 정보를 불러오지 못했어요'} kind={errorKind} onRetry={reload} />}
            </View>
          )}
        </View>

        {data && (() => {
          const { confirmed, pending } = data.character.exp;
          const total = confirmed + pending;
          return (
            <View style={{ paddingHorizontal: 24, paddingTop: 24, gap: 24 }}>
              {/* 알약 탭 (참고 이미지의 Overview · Story) */}
              <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 8 }}>
                {([['overview', '개요'], ['items', `아이템${items?.length ? ` ${items.length}` : ''}`]] as const).map(([id, label]) => {
                  const on = tab === id;
                  return (
                    <Tap key={id} label={label} onPress={() => setTab(id)}
                      style={{ height: 36, paddingHorizontal: 18, borderRadius: 999, backgroundColor: on ? colors.surface2 : 'transparent', justifyContent: 'center' }}>
                      <View accessibilityRole="tab" accessibilityState={{ selected: on }}>
                        <Txt w={on ? 600 : 400} size={13} color={on ? colors.text : colors.textTertiary}>{label}</Txt>
                      </View>
                    </Tap>
                  );
                })}
              </View>

              {tab === 'overview' ? (
                <>
                  {/* 스킬 (참고 이미지의 Role · DAMAGE) */}
                  <View style={{ gap: 2 }}>
                    <Txt size={15} color={colors.textSecondary}>스킬</Txt>
                    <Txt w={700} size={32} ls={-0.5} accessibilityRole="header">운동 {EXERCISE_CATALOG.length}종 · 스킬 {EXERCISE_CATALOG.length}개</Txt>
                    <Txt size={14} lh={1.6} color={colors.textSecondary} style={{ marginTop: 8 }}>
                      운동 1회가 1번의 공격이 되고, 운동마다 스킬이 달라요. 카메라가 인정한 횟수만큼 캐릭터가 주간 보스를 공격합니다.
                    </Txt>
                    {/* 운동별 스킬 (2026-12-07 15종으로 넓힘. 스킬 이름은 가안, src/game/rules.ts SKILL_NAMES) */}
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                      {EXERCISE_CATALOG.map((e) => (
                        <View key={e.code} accessible accessibilityLabel={`${e.name}: ${skillName(e.code)}`}
                          style={{ paddingVertical: 6, paddingHorizontal: 10, borderRadius: 999, backgroundColor: colors.surface2 }}>
                          <Txt size={13}><Txt size={13} color={colors.textSecondary}>{e.name} · </Txt>{skillName(e.code)}</Txt>
                        </View>
                      ))}
                    </View>
                  </View>

                  {/* 경험치 */}
                  <View style={{ gap: 8 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Txt w={600} size={14}>경험치</Txt>
                      <Txt size={13} color={colors.textSecondary}>
                        {pending > 0 ? `+${pending.toLocaleString()} 24시간 뒤 확정` : `${confirmed.toLocaleString()} 확정`}
                      </Txt>
                    </View>
                    {/* 막대 전체 = 확정 + 확정 대기. 레벨업 기준 경험치는 서버에 없어 비율로만 그린다 */}
                    <View accessibilityLabel={`경험치 확정 ${confirmed}, 확정 대기 ${pending}`} style={{ height: 10, borderRadius: 999, backgroundColor: colors.surface2, overflow: 'hidden' }}>
                      {total > 0 && <View style={abs({ left: 0, top: 0, bottom: 0, width: '100%', backgroundColor: '#5A6B3A' })} />}
                      {total > 0 && <View style={abs({ left: 0, top: 0, bottom: 0, width: `${(confirmed / total) * 100}%`, backgroundColor: colors.accent })} />}
                    </View>
                  </View>

                  {/* 운동 요약 (참고 이미지의 Abilities: 동그라미 + 이름) */}
                  <View style={{ gap: 16 }}>
                    <Txt w={700} size={16} accessibilityRole="header">운동 요약</Txt>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
                      {([
                        ['완료한 운동', data.subs ? `${done.length}${more ? '+' : ''}` : '—'],
                        ['인정 횟수', data.subs ? `${reps.toLocaleString()}${more ? '+' : ''}` : '—'],
                        ['확정 경험치', confirmed.toLocaleString()],
                      ] as const).map(([k, v], i) => (
                        <View key={k} accessible accessibilityLabel={`${k} ${v}`} style={{ alignItems: 'center', gap: 10 }}>
                          <View style={{ width: 76, height: 76, borderRadius: 999, backgroundColor: i === 0 ? colors.accent : colors.surface2, alignItems: 'center', justifyContent: 'center' }}>
                            <Txt w={700} size={v.length > 5 ? 15 : 20} color={i === 0 ? colors.onAccent : colors.text} numberOfLines={1}>{v}</Txt>
                          </View>
                          <Txt w={600} size={12} color={colors.textSecondary}>{k}</Txt>
                        </View>
                      ))}
                    </View>
                    {data.subs === null && (
                      <Txt size={12} color={TONE_COLOR.danger}>운동 기록을 불러오지 못했어요. 아래로 당겨 다시 불러오세요.</Txt>
                    )}
                  </View>
                </>
              ) : (
                /* 최근 얻은 아이템 (API-044) */
                <View style={{ gap: 12 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <Txt w={700} size={16} accessibilityRole="header">최근 얻은 아이템</Txt>
                    {!!items?.length && <Txt size={13} color={colors.textSecondary}>24시간 뒤 사용 가능</Txt>}
                  </View>
                  {items === null ? (
                    <Txt size={13} color={TONE_COLOR.danger}>아이템을 불러오지 못했어요. 아래로 당겨 다시 불러오세요.</Txt>
                  ) : items && items.length === 0 ? (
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
                              style={{ width: 70, height: 70, borderRadius: 999, borderWidth: 1.5, borderColor: it ? (isLocked ? colors.accent : colors.border) : colors.border, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' }}>
                              {it && (
                                <>
                                  <Icon d={BOX} size={24} color={isLocked ? colors.accent : colors.text} />
                                  {isLocked && (
                                    <View style={abs({ right: -2, top: -2, width: 22, height: 22, borderRadius: 999, backgroundColor: '#000000', borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' })}>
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
              )}
            </View>
          );
        })()}
      </ScrollView>
      <TabBar active="me" guildId={data ? data.me.guildId : undefined} />
    </View>
  );
}

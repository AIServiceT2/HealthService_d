// 캐릭터 정보 (시안 design 2/screens/CharacterStats.html · 02 홈 · F-01 캐릭터 성장 조회). API-005·007·044
// 경험치는 확정(confirmed)과 24시간 확정 대기(pending)를 나눠 보여 주고, 확정 대기를 확정에 더해 표시하지 않는다 (DESIGN.md 4절, backlog US-04).
// 능력치 4칸(상체·하체·코어·지구력)은 서버 능력치 축이 미정이라 시안의 [N] 자리 표시를 그대로 둔다.
import { RefreshControl, ScrollView, View, useWindowDimensions } from 'react-native';
import { api, game } from '../../src/auth/session';
import { skillName } from '../../src/game/rules';
import { useLoad } from '../../src/game/useLoad';
import { home, type InventoryItem } from '../../src/home/api';
import { BOX, LOCK, TONE_COLOR, abs, avatarImg, kstShort } from '../../src/home/design';
import { BackButton, ErrorState, FRAME, Icon, Img, Loading, Txt, colors } from '../../src/ui/kit';

const SKILL = 'M17.168 4.945a1 1 0 1 1 1.664 1.11l-2 3a1 1 0 0 1-.636.425L14 9.92v3.775l1.285-.128a1.5 1.5 0 0 1 1.64 1.659l-.43 3.885a1 1 0 0 1-1.99-.22l.364-3.273-3.062.307-.284 1.993a2 2 0 0 1-.317.826l-1.874 2.812a1 1 0 1 1-1.664-1.11l1.874-2.811.458-3.207.002-3.707-.901.18-1.769 2.655a1 1 0 1 1-1.664-1.11l1.885-2.828a1.5 1.5 0 0 1 .954-.638l6.89-1.378zM13 5a1 1 0 1 0-2 0 1 1 0 0 0 2 0m2 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0';

// 능력치 카드 [이름, 아이콘 path, 강조(하체), 설명] — TODO: 값 미정 (능력치 축 미정, 시안 예시 그대로)
const STAT_CARDS: [string, string, boolean, string][] = [
  ['상체', 'M15 3a6 6 0 0 1 5.996 5.775L21 9v2a1 1 0 0 1-.883.993L20 12h-2v7a2 2 0 0 1-1.85 1.995L16 21H8a2 2 0 0 1-1.995-1.85L6 19v-7H4a1 1 0 0 1-.993-.883L3 11V9a6 6 0 0 1 5.775-5.996L9 3zm.998 2.126a4 4 0 0 1-7.996 0 4.002 4.002 0 0 0-2.997 3.668L5 9v1h2a1 1 0 0 1 .993.883L8 11v8h8v-8a1 1 0 0 1 .883-.993L17 10h2V9a4.002 4.002 0 0 0-3.002-3.874M14 5h-4a2 2 0 1 0 4 0', false, '변화 없음'],
  ['하체', 'M16.105 2a2 2 0 0 1 1.964 1.621l.024.158 1.777 16a2 2 0 0 1-1.84 2.216l-.147.005h-3.08a2 2 0 0 1-1.911-1.407l-.042-.16L12 16.61l-.85 3.824a2 2 0 0 1-1.788 1.56L9.198 22h-3.08a2 2 0 0 1-2-2.074l.011-.147 1.778-16a2 2 0 0 1 1.828-1.773L7.895 2zm.333 5H7.562L6.117 20h3.08l1.827-8.217a1 1 0 0 1 1.952 0L14.802 20h3.08L16.439 7Zm-.333-3h-8.21l-.111 1h8.432z', true, '최근 +[N] · 확정 대기'], // TODO: 값 미정
  ['코어', 'm17.068 2.001.116.013a1 1 0 0 1 .822 1.15c-.43 2.58.088 5.416 1.428 8.43 1.174 2.643.82 5.424-.455 8.064a13.59 13.59 0 0 1-.632 1.165l-.232.364a7.37 7.37 0 0 1-.306.427 1 1 0 0 1-1.65-1.124l.072-.104c.361-.503.678-1.04.947-1.598.79-1.636 1.143-3.297.879-4.883-1.91.469-3.041 1.307-3.753 2.35-.813 1.19-1.175 2.786-1.305 4.79a1.004 1.004 0 0 1-1 .955c-.53 0-.975-.425-.998-.956-.13-2.003-.492-3.598-1.305-4.79-.708-1.036-1.829-1.87-3.717-2.34-.261 1.583.092 3.242.88 4.874.215.445.458.882.734 1.294l.213.304a1 1 0 0 1-1.578 1.228 7.371 7.371 0 0 1-.306-.427l-.232-.364c-.2-.328-.417-.72-.632-1.165-1.274-2.64-1.63-5.421-.455-8.064 1.34-3.014 1.858-5.85 1.428-8.43a1 1 0 1 1 1.972-.328c.482 2.89-.04 5.971-1.4 9.174 2.197.575 3.73 1.632 4.745 3.117.252.37.468.76.652 1.167.184-.407.4-.797.652-1.167 1.019-1.493 2.564-2.553 4.778-3.126-1.356-3.2-1.878-6.278-1.396-9.165A1 1 0 0 1 17.068 2ZM12 8a1 1 0 1 1 0 2 1 1 0 0 1 0-2', false, '변화 없음'],
  ['지구력', 'M12 4.339c2.072-1.686 4.534-1.68 6.494-.538 2.095 1.221 3.569 3.7 3.504 6.592-.079 3.52-2.752 6.634-7.323 9.424l-.356.214c-.331.198-.662.398-1.007.573-.405.206-.85.396-1.312.396-.463 0-.907-.19-1.313-.396-.23-.117-.453-.244-.674-.375l-.332-.198c-4.788-2.844-7.598-6.029-7.679-9.638-.065-2.892 1.409-5.37 3.504-6.592C7.466 2.66 9.928 2.653 12 4.34Zm-2.07 6.037-1.036 2.071A1 1 0 0 1 8 13H4.776c.925 1.646 2.713 3.348 5.55 5.085l.376.227c.294.175.586.354.891.509.13.066.265.134.407.173.142-.04.276-.107.407-.173.203-.103.4-.218.597-.334l.294-.175c3.056-1.816 4.961-3.594 5.926-5.312h-3.689l-1.703 2.555a1 1 0 0 1-1.751-.16l-2.15-5.02Zm7.557-4.846c-1.394-.812-3.136-.784-4.644.742a1.188 1.188 0 0 1-1.686 0C9.65 4.746 7.907 4.718 6.513 5.53c-1.444.841-2.56 2.628-2.511 4.818.003.144.012.29.028.434l.03.218h3.322l1.724-3.447a1 1 0 0 1 1.755-.061l.058.114 2.273 5.304.976-1.465a1 1 0 0 1 .708-.437L15 11h4.94a4.98 4.98 0 0 0 .058-.652c.05-2.19-1.067-3.977-2.511-4.818', false, '변화 없음'],
];

export default function CharacterStats() {
  const { height } = useWindowDimensions();
  const { data, error, loading, reload } = useLoad(async () => {
    const [me, character, items] = await Promise.all([
      api.me(), game.myCharacter(), home.inventory().catch(() => null as InventoryItem[] | null),
    ]);
    return { me, character, items };
  }, []);

  const items = data?.items;
  const locked = items?.filter((i) => i.status === 'LOCKED') ?? [];
  const nextUnlock = locked.map((i) => i.unlockAt).sort()[0];
  const slots = Math.max(4, items?.length ?? 0);
  const itemRows = Math.ceil(slots / 4);
  const contentH = Math.max(height, FRAME.height, 620 + itemRows * 76 + 60);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ height: contentH }} bounces={false}
      refreshControl={<RefreshControl refreshing={!!data && loading} onRefresh={reload} tintColor={colors.accent} />}>
      <BackButton />
      <Txt w={700} size={17} align="center" accessibilityRole="header" style={abs({ left: 0, right: 0, top: 58 })}>캐릭터 정보</Txt>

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
            <View style={abs({ left: 20, right: 20, top: 108, height: 188, borderRadius: 20, backgroundColor: colors.surface, overflow: 'hidden' })}>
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

            {/* 능력치 — 축이 미정이라 시안 자리 표시 그대로 */}
            <Txt w={700} size={14} style={abs({ left: 20, top: 341 })}>능력치</Txt>
            <View style={abs({ left: 20, right: 20, top: 372, flexDirection: 'row', flexWrap: 'wrap', gap: 10 })}>
              {STAT_CARDS.map(([name, d, hot, note]) => (
                <View key={name} style={{ width: 170, padding: 14, borderRadius: 16, backgroundColor: colors.surface, gap: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Icon d={d} size={20} color={hot ? colors.accent : colors.text} />
                      <Txt w={700} size={14}>{name}</Txt>
                    </View>
                    <Txt face="display" size={20} color={hot ? colors.accent : colors.text}>[N]</Txt>{/* TODO: 값 미정 */}
                  </View>
                  <Txt size={13} color={colors.textSecondary}>{note}</Txt>
                </View>
              ))}
            </View>

            {/* 최근 얻은 아이템 (API-044) */}
            <View style={abs({ left: 20, right: 20, top: 588, gap: 12 })}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <Txt w={700} size={14} accessibilityRole="header">최근 얻은 아이템</Txt>
                <Txt size={13} color={colors.textSecondary}>24시간 뒤 사용 가능</Txt>
              </View>
              {items === null ? (
                <Txt size={13} color={TONE_COLOR.danger}>아이템을 불러오지 못했어요. 아래로 당겨 다시 불러오세요.</Txt>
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
                  {items && items.length === 0 && <Txt size={13} color={colors.textSecondary}>아직 얻은 아이템이 없어요. 운동 보상이 지급되면 여기에 보여요.</Txt>}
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

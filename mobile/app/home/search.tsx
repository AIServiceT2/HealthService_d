// 운동 검색 (시안 없음, 2026-12-02 추가 요청). 홈 위쪽 검색창을 누르면 열린다.
// 카테고리(전체·하체·상체·코어·유산소)별 운동 이름을 보여 주고, 글자를 치면 이름·단련 부위로 거른다.
// 서버 운동 목록(API-018)에 있는 운동만 눌러서 튜토리얼로 갈 수 있고, 나머지는 '준비 중' (src/workout/catalog.ts).
// 2026-12-02: 15개 중 14개가 '준비 중'이라 화면이 비활성 버튼으로 가득 찼다 → 지금 할 수 있는 운동을 맨 위에 따로 보여 주고,
// 검색어가 없으면 '준비 중' 운동은 접어 둔다 (펼치기 버튼). 검색 중에는 모두 보여 준다.
import { useMemo, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { game } from '../../src/auth/session';
import { useLoad } from '../../src/game/useLoad';
import { SEARCH } from '../../src/home/design';
import { CATEGORY_LABEL, CATEGORY_ORDER, EXERCISE_CATALOG, matchesQuery, type CatalogExercise, type ExerciseCategory } from '../../src/workout/catalog';
import { BackButton, Icon, Loading, Tap, Txt, colors, familyOf, radius, useGo } from '../../src/ui/kit';

type Tab = 'ALL' | ExerciseCategory;
const TABS: { id: Tab; label: string }[] = [{ id: 'ALL', label: '전체' }, ...CATEGORY_ORDER.map((c) => ({ id: c, label: CATEGORY_LABEL[c] }))];
const CLEAR = 'm12 13.414 5.657 5.657a1 1 0 0 0 1.414-1.414L13.414 12l5.657-5.657a1 1 0 0 0-1.414-1.414L12 10.586 6.343 4.929A1 1 0 0 0 4.93 6.343L10.586 12l-5.657 5.657a1 1 0 1 0 1.414 1.414z';

export default function ExerciseSearch() {
  const go = useGo();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<Tab>('ALL');
  const [showSoon, setShowSoon] = useState(false);
  // 서버가 열어 둔 운동 (실패하면 모두 '준비 중'으로 보이지 않게, 불러오는 동안은 누를 수 없게만 둔다)
  const { data, loading } = useLoad(() => game.exercises(), []);
  const open = useMemo(() => new Set(data?.items.map((e) => e.code) ?? []), [data]);

  const searching = query.trim().length > 0;
  const { ready, groups, soonCount } = useMemo(() => {
    const hits = EXERCISE_CATALOG.filter((e) => (tab === 'ALL' || e.category === tab) && matchesQuery(e, query));
    const soon = hits.filter((e) => !open.has(e.code));
    return {
      ready: hits.filter((e) => open.has(e.code)),
      soonCount: soon.length,
      groups: CATEGORY_ORDER
        .map((c) => ({ category: c, items: soon.filter((e) => e.category === c) }))
        .filter((g) => g.items.length > 0),
    };
  }, [query, tab, open]);
  const soonOpen = searching || showSoon;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* 뒤로가기 + 검색창 (홈 검색창과 같은 높이·모양) */}
      <BackButton fallback="Home" />
      <View style={{ position: 'absolute', left: 76, right: 20, top: 48, height: 44, paddingLeft: 14, paddingRight: 6, borderRadius: 999, borderWidth: 1.5, borderColor: colors.accent, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Icon d={SEARCH} size={18} color={colors.textSecondary} />
        <TextInput
          autoFocus value={query} onChangeText={setQuery} returnKeyType="search"
          accessibilityLabel="운동 검색" placeholder="운동 검색 (예: 스쿼트)" placeholderTextColor="#757575"
          style={{ flexGrow: 1, flexShrink: 1, minWidth: 0, color: colors.text, fontFamily: familyOf('body', 400), fontSize: 14, paddingVertical: 0, outlineStyle: 'none' } as never}
        />
        {query.length > 0 && (
          <Tap label="검색어 지우기" onPress={() => setQuery('')} style={{ width: 32, height: 32, borderRadius: 999, alignItems: 'center', justifyContent: 'center' }}>
            <Icon d={CLEAR} size={16} color={colors.textSecondary} />
          </Tap>
        )}
      </View>

      {/* 카테고리 탭 (홈 분야 탭과 같은 모양: 선택 시 흰 글자 굵게 + 라임 밑줄) */}
      <View accessibilityRole="tablist" style={{ position: 'absolute', left: 20, right: 20, top: 108, flexDirection: 'row', gap: 22 }}>
        {TABS.map((t) => {
          const on = t.id === tab;
          return (
            <Tap key={t.id} label={`${t.label} 운동`} onPress={() => setTab(t.id)} style={{ height: 36, justifyContent: 'center' }}>
              <Txt w={on ? 700 : 400} size={15} color={on ? colors.text : colors.textTertiary}>{t.label}</Txt>
              <View style={{ position: 'absolute', left: 0, bottom: 0, width: 22, height: 3, borderRadius: 999, backgroundColor: on ? colors.accent : 'transparent' }} />
            </Tap>
          );
        })}
      </View>

      <ScrollView
        style={{ flex: 1, marginTop: 156 }} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 40, gap: 24 }}
      >
        {!data && loading ? (
          <Loading label="운동 목록을 불러오는 중" />
        ) : ready.length === 0 && soonCount === 0 ? (
          <View style={{ paddingTop: 60, alignItems: 'center', gap: 6 }}>
            <Txt w={600} size={15} align="center">{searching ? `'${query.trim()}'에 맞는 운동이 없어요` : '이 분야 운동이 없어요'}</Txt>
            <Txt size={13} color={colors.textSecondary} align="center">다른 이름이나 부위(예: 허벅지)로 찾아보세요</Txt>
          </View>
        ) : (
          <>
            {/* 지금 할 수 있는 운동 */}
            {ready.length > 0 && (
              <View style={{ gap: 8 }}>
                <Txt w={600} size={13} color={colors.accent} style={{ paddingHorizontal: 4 }}>지금 할 수 있어요 · {ready.length}</Txt>
                <View style={{ borderRadius: radius.card, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.accent, overflow: 'hidden' }}>
                  {ready.map((e, i) => (
                    <ExerciseRow key={e.code} exercise={e} available divider={i > 0} onPress={() => go('Tutorial', { exerciseCode: e.code })} />
                  ))}
                </View>
              </View>
            )}

            {/* 준비 중인 운동: 검색어가 없으면 접어 둔다 */}
            {soonCount > 0 && !soonOpen && (
              <Tap label={`준비 중인 운동 ${soonCount}개 보기`} onPress={() => setShowSoon(true)}
                style={{ height: 48, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                <Txt w={600} size={14} color={colors.textSecondary}>준비 중인 운동 {soonCount}개 보기</Txt>
              </Tap>
            )}
            {soonOpen && groups.map((g) => (
              <View key={g.category} style={{ gap: 8 }}>
                <Txt w={600} size={13} color={colors.textSecondary} style={{ paddingHorizontal: 4 }}>{CATEGORY_LABEL[g.category]} · 준비 중 {g.items.length}</Txt>
                <View style={{ borderRadius: radius.card, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' }}>
                  {g.items.map((e, i) => (
                    <ExerciseRow key={e.code} exercise={e} available={false} divider={i > 0} onPress={() => undefined} />
                  ))}
                </View>
              </View>
            ))}
            {soonOpen && !searching && soonCount > 0 && (
              <Tap label="준비 중인 운동 접기" onPress={() => setShowSoon(false)} style={{ height: 40, alignItems: 'center', justifyContent: 'center' }}>
                <Txt size={13} color={colors.textTertiary}>접기</Txt>
              </Tap>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function ExerciseRow({ exercise: e, available, divider, onPress }: { exercise: CatalogExercise; available: boolean; divider: boolean; onPress: () => void }) {
  return (
    <Tap
      label={available ? `${e.name}, 바로 시작` : `${e.name}, 준비 중`} onPress={available ? onPress : undefined} disabled={!available}
      style={{ minHeight: 60, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: divider ? 1 : 0, borderTopColor: colors.border }}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Txt w={700} size={15} color={available ? colors.text : colors.textSecondary}>{e.name}</Txt>
        <Txt size={12} color={colors.textTertiary}>단련 부위 · {e.part}</Txt>
      </View>
      {available ? (
        <View style={{ height: 28, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.accent, justifyContent: 'center' }}>
          <Txt w={700} size={12} color={colors.onAccent}>시작하기</Txt>
        </View>
      ) : (
        <View style={{ height: 28, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.surface2, justifyContent: 'center' }}>
          <Txt w={600} size={12} color={colors.textTertiary}>준비 중</Txt>
        </View>
      )}
    </Tap>
  );
}

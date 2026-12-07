// 운동 검색 (시안 없음, 2026-12-02 추가 요청). 홈 위쪽 검색창을 누르면 열린다.
// 2026-12-06 이시은 요청(참고 이미지 7): 닫기(X) · 큰 제목 '무엇을 / 찾고 계신가요?' · 밑줄 검색창 · '추천 검색어' 알약 태그.
// 태그를 누르면 그 말로 검색한다. 글자를 치면 이름·단련 부위·분야로 거른 결과가 태그 자리에 나온다.
// 서버 운동 목록(API-018)에 있는 운동만 눌러서 튜토리얼로 갈 수 있고, 나머지는 '준비 중' (src/workout/catalog.ts).
import { useMemo, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { game } from '../../src/auth/session';
import { useLoad } from '../../src/game/useLoad';
import { SEARCH } from '../../src/home/design';
import { CATEGORY_LABEL, CATEGORY_ORDER, EXERCISE_CATALOG, matchesQuery, type CatalogExercise } from '../../src/workout/catalog';
import { Icon, Loading, Tap, Txt, colors, familyOf, radius, useGo } from '../../src/ui/kit';

const CLOSE = 'm12 13.414 5.657 5.657a1 1 0 0 0 1.414-1.414L13.414 12l5.657-5.657a1 1 0 0 0-1.414-1.414L12 10.586 6.343 4.929A1 1 0 0 0 4.93 6.343L10.586 12l-5.657 5.657a1 1 0 1 0 1.414 1.414z'; // MingCute close_line
// 추천 검색어: 운동 이름 몇 개 + 분야 + 자주 찾는 부위 [제안]
const SUGGESTED = ['스쿼트', '런지', '푸시업', '버드독', '하이 니', '하체', '상체', '코어', '유산소', '허벅지', '엉덩이', '복부'];

export default function ExerciseSearch() {
  const go = useGo();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  // 서버가 열어 둔 운동 (불러오는 동안은 누를 수 없게만 둔다)
  const { data, loading } = useLoad(() => game.exercises(), []);
  const open = useMemo(() => new Set(data?.items.map((e) => e.code) ?? []), [data]);

  const searching = query.trim().length > 0;
  const { ready, groups, soonCount } = useMemo(() => {
    const hits = EXERCISE_CATALOG.filter((e) => matchesQuery(e, query));
    const soon = hits.filter((e) => !open.has(e.code));
    return {
      ready: hits.filter((e) => open.has(e.code)),
      soonCount: soon.length,
      groups: CATEGORY_ORDER
        .map((c) => ({ category: c, items: soon.filter((e) => e.category === c) }))
        .filter((g) => g.items.length > 0),
    };
  }, [query, open]);
  const close = () => (router.canGoBack() ? router.back() : go('Home', undefined, { replace: true }));

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* 닫기 */}
      <Tap label="검색 닫기" onPress={close} style={{ position: 'absolute', left: 12, top: 44, width: 48, height: 48, alignItems: 'center', justifyContent: 'center', zIndex: 1 }}>
        <Icon d={CLOSE} size={30} color={colors.text} />
      </Tap>

      <ScrollView
        style={{ flex: 1 }} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: 112, paddingHorizontal: 28, paddingBottom: insets.bottom + 40 }}
      >
        {/* 제목 */}
        <Txt size={32} lh={1.3} accessibilityRole="header">무엇을{'\n'}<Txt w={700} size={32}>찾고 계신가요?</Txt></Txt>

        {/* 밑줄 검색창 */}
        <View style={{ marginTop: 44, height: 56, flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 2, borderBottomColor: focused ? colors.accent : colors.borderStrong }}>
          <TextInput
            autoFocus value={query} onChangeText={setQuery} returnKeyType="search"
            onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
            accessibilityLabel="운동 검색" placeholder="검색어를 입력하세요." placeholderTextColor="#636366"
            style={{ flexGrow: 1, flexShrink: 1, minWidth: 0, color: colors.text, fontFamily: familyOf('body', 400), fontSize: 20, paddingVertical: 0, outlineStyle: 'none' } as never}
          />
          {searching ? (
            <Tap label="검색어 지우기" onPress={() => setQuery('')} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
              <Icon d={CLOSE} size={20} color={colors.textSecondary} />
            </Tap>
          ) : (
            <View style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
              <Icon d={SEARCH} size={28} color={colors.text} />
            </View>
          )}
        </View>

        {!searching ? (
          /* 추천 검색어 */
          <View style={{ marginTop: 40, gap: 12 }}>
            <Txt size={14} color={colors.textSecondary}>추천 검색어</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {SUGGESTED.map((t) => (
                <Tap key={t} label={`${t} 검색`} onPress={() => setQuery(t)}
                  style={{ height: 46, paddingHorizontal: 20, borderRadius: 999, borderWidth: 1, borderColor: colors.borderStrong, justifyContent: 'center' }}>
                  <Txt size={16}>{t}</Txt>
                </Tap>
              ))}
            </View>
          </View>
        ) : !data && loading ? (
          <View style={{ marginTop: 40 }}><Loading label="운동 목록을 불러오는 중" /></View>
        ) : ready.length === 0 && soonCount === 0 ? (
          <View style={{ paddingTop: 60, alignItems: 'center', gap: 6 }}>
            <Txt w={600} size={15} align="center">'{query.trim()}'에 맞는 운동이 없어요</Txt>
            <Txt size={13} color={colors.textSecondary} align="center">다른 이름이나 부위(허벅지·복부 등)로 찾아보세요</Txt>
          </View>
        ) : (
          <View style={{ marginTop: 28, gap: 24 }}>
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
            {/* 준비 중인 운동 */}
            {groups.map((g) => (
              <View key={g.category} style={{ gap: 8 }}>
                <Txt w={600} size={13} color={colors.textSecondary} style={{ paddingHorizontal: 4 }}>{CATEGORY_LABEL[g.category]} · 준비 중 {g.items.length}</Txt>
                <View style={{ borderRadius: radius.card, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' }}>
                  {g.items.map((e, i) => (
                    <ExerciseRow key={e.code} exercise={e} available={false} divider={i > 0} onPress={() => undefined} />
                  ))}
                </View>
              </View>
            ))}
          </View>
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

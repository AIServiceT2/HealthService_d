// 운동 선택 (시안 'WorkoutSelectCard'). F-02·F-10 / US-01
// 운동 목록(API-018). 2026-12-07: 스쿼트 1종 → AI 엔진이 판정할 수 있는 15종 (src/workout/catalog.ts, 성민규 요청으로 범위 넓힘).
// 분야 탭(하체·상체·코어·유산소)마다 카드를 넘기고, 가운데 카드가 고른 운동이다. 서버 목록에 없는 운동은 잠금으로 보여 준다.
// 다음: 튜토리얼 → 목표 설정 → 카메라 동의 → 촬영 안내 → 카메라
// 2026-12-06: 분야 탭을 참고 이미지 5처럼 라임 알약으로 바꿈.
import { useMemo, useRef, useState } from 'react';
import { ScrollView, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';
import { game } from '../../src/auth/session';
import { useLoad } from '../../src/game/useLoad';
import { EXERCISE_CATALOG, type ExerciseCategory } from '../../src/workout/catalog';
import { TabBar, TAB_SPACE } from '../../src/ui/TabBar';
import { BackButton, ErrorState, FRAME, ICON, IMG, Icon, Img, Loading, PrimaryButton, Screen, Tap, Txt, colors } from '../../src/ui/kit';

const LOCK = 'M12 2a6 6 0 0 1 5.996 5.775L18 8h1a2 2 0 0 1 1.995 1.85L21 10v10a2 2 0 0 1-1.85 1.995L19 22H5a2 2 0 0 1-1.995-1.85L3 20V10a2 2 0 0 1 1.85-1.995L5 8h1a6 6 0 0 1 6-6m7 8H5v10h14zm-7 2a2 2 0 0 1 1.134 3.647l-.134.085V17a1 1 0 0 1-1.993.117L11 17v-1.268A2 2 0 0 1 12 12m0-8a4 4 0 0 0-4 4h8a4 4 0 0 0-4-4';

type Group = ExerciseCategory;
type Card = { key: string; name: string; img: keyof typeof IMG; part: string; code: string | null };

const TABS: { id: Group; label: string }[] = [
  { id: 'LOWER', label: '하체' }, { id: 'UPPER', label: '상체' }, { id: 'CORE', label: '코어' }, { id: 'CARDIO', label: '유산소' },
];
const CARD_W = 216;
const GAP = 18;
// 카드 그림: 운동별 그림이 없어 있는 부위 그림을 나눠 쓴다 [제안]
const CARD_IMG: Record<string, keyof typeof IMG> = {
  SQUAT: 'legs_front_v2', LUNGE: 'legs_back_v2', SIDE_LUNGE: 'legs_front_v2', CALF_RAISE: 'calves_back',
};
const GROUP_IMG: Record<Group, keyof typeof IMG> = { LOWER: 'g_lower', UPPER: 'g_upper', CORE: 'g_core', CARDIO: 'g_cardio' };

export default function WorkoutSelectCard() {
  const { width } = useWindowDimensions();
  const [group, setGroup] = useState<Group>('LOWER');
  const [index, setIndex] = useState(0);
  const scroller = useRef<ScrollViewInstance>(null);
  const { data, error, errorKind, loading, reload } = useLoad(() => game.exercises(), [], { key: 'exercises' });

  // 서버 운동 목록(API-018)에 있는 운동만 고를 수 있다
  const open = useMemo(() => new Set(data?.items.map((e) => e.code) ?? []), [data]);
  const cards = useMemo<Card[]>(() => EXERCISE_CATALOG.filter((e) => e.category === group).map((e) => ({
    key: e.code, name: e.name, img: CARD_IMG[e.code] ?? GROUP_IMG[group], part: `단련 부위 · ${e.part}`,
    code: open.has(e.code) ? e.code : null,
  })), [group, open]);
  const picked = cards[Math.min(index, cards.length - 1)] ?? null;

  // 시안은 가운데 카드가 화면 가운데보다 12px 왼쪽 (left -159 + 234 = 75).
  // 화면 폭은 앱 틀(390) 기준. 넓은 노트북 웹에서 창 폭으로 계산하면 여백이 틀보다 커져 카드가 오른쪽 밖으로 밀리고
  // 처음에 빈 화면이 보였다 (2026-12-07, onboarding/avatar.tsx와 같은 방식)
  const frameW = Math.min(width, FRAME.width);
  const side = Math.max(16, (frameW - CARD_W) / 2 - 12);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIndex(Math.max(0, Math.min(cards.length - 1, Math.round(e.nativeEvent.contentOffset.x / (CARD_W + GAP)))));
  };
  const pickTab = (g: Group) => { setGroup(g); setIndex(0); };
  const tabLabel = TABS.find((t) => t.id === group)?.label ?? '';

  if (!data) {
    return (
      <Screen>
        <BackButton fallback="Home" />
        <View style={{ position: 'absolute', left: 0, right: 0, top: 104, bottom: 0 }}>
          {loading ? <Loading label="운동 목록을 불러오는 중" /> : <ErrorState message={error ?? '운동 목록을 불러오지 못했어요'} kind={errorKind} onRetry={reload} />}
        </View>
        <TabBar active="workout" />
      </Screen>
    );
  }

  return (
    <Screen>
      <BackButton fallback="Home" />

      {/* 운동 분야 탭: 고른 탭은 라임 알약 (2026-12-06, 참고 이미지 5) */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: 104, height: 68, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.bg, shadowColor: '#000000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.6, shadowRadius: 10, elevation: 6, zIndex: 1 }}>
        <View accessibilityRole="tablist" accessibilityLabel="운동 분야" style={{ flexDirection: 'row', width: '100%', justifyContent: 'space-between' }}>
          {TABS.map((t) => {
            const on = t.id === group;
            return (
              <Tap key={t.id} label={t.label} onPress={() => pickTab(t.id)}
                style={{ height: 46, paddingHorizontal: 20, borderRadius: 999, backgroundColor: on ? colors.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                <View accessibilityRole="tab" accessibilityState={{ selected: on }}>
                  <Txt w={on ? 700 : 500} size={16} color={on ? colors.onAccent : colors.textTertiary}>{t.label}</Txt>
                </View>
              </Tap>
            );
          })}
        </View>
      </View>

      {/* 안내 */}
      <View style={{ position: 'absolute', left: 32, right: 32, top: 192, height: 44, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
        <Txt w={700} size={13}>한 번에 하나만 선택할 수 있습니다</Txt>
      </View>

      {/* 운동 카드 줄 (가로로 넘김) */}
      <ScrollView
        ref={scroller} key={group} horizontal showsHorizontalScrollIndicator={false}
        snapToInterval={CARD_W + GAP} decelerationRate="fast"
        onLayout={() => scroller.current?.scrollTo({ x: 0, animated: false })}
        onMomentumScrollEnd={onScroll}
        contentContainerStyle={{ paddingHorizontal: side, gap: GAP }}
        style={{ position: 'absolute', left: 0, right: 0, top: 268, height: 404 }}
      >
        {cards.map((c, i) => <ExerciseCard key={c.key} card={c} selected={i === index} onPress={() => {
          setIndex(i); scroller.current?.scrollTo({ x: i * (CARD_W + GAP), animated: true });
        }} />)}
      </ScrollView>

      {/* 페이지 점 */}
      <View accessibilityLabel={`${tabLabel} ${cards.length}개 중 ${index + 1}번째`} style={{ position: 'absolute', left: 0, right: 0, top: 684, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        {cards.map((c, i) => (
          <View key={c.key} style={{ width: i === index ? 22 : 8, height: 8, borderRadius: 999, backgroundColor: i === index ? colors.accent : colors.borderStrong }} />
        ))}
      </View>

      {/* 아래 내비게이션 바 위로 올린다 (2026-12-06 이시은 요청: 운동 화면에도 하단 바) */}
      <View style={{ position: 'absolute', left: 20, right: 20, bottom: TAB_SPACE }}>
        <PrimaryButton
          label={picked?.code ? `${picked.name} 튜토리얼로` : '튜토리얼로 넘어가기'} to="Tutorial"
          params={picked?.code ? { exerciseCode: picked.code } : undefined}
          disabled={!picked?.code} style={{ alignSelf: 'center' }}
        />
      </View>
      <TabBar active="workout" />
    </Screen>
  );
}

function ExerciseCard({ card, selected, onPress }: { card: Card; selected: boolean; onPress: () => void }) {
  const open = card.code != null;
  const on = open && selected;
  return (
    <Tap
      label={!open ? `${card.name}, 준비 중` : on ? `${card.name}, 선택됨` : card.name} onPress={onPress}
      style={{ width: CARD_W, height: 404, borderRadius: 26, borderWidth: 2, borderColor: on ? colors.accent : colors.borderStrong, overflow: 'hidden', backgroundColor: '#000000', opacity: open ? 1 : 0.6 }}
    >
      <View style={{ height: 248, alignItems: 'center', justifyContent: 'center', paddingBottom: 10 }}>
        <Img src={card.img} style={{ height: 220, width: 120 }} />
      </View>
      <View style={{ flexGrow: 1, marginTop: -14, borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: '#000000', paddingTop: 16, paddingHorizontal: 12, paddingBottom: 14, alignItems: 'center', gap: 8 }}>
        <Txt face="display" size={17} align="center">{card.name}</Txt>
        {/* 난이도 칩: 값이 정해지지 않아 숨김 ('[미정]'이 사용자에게 보였음, 2026-12-07). 값이 정해지면 다시 둔다 */}
        {/* 스쿼트 기본 목표는 30회 × 1세트 (user-flows 1단계). 잠금 카드는 값 미정 TODO: 값 미정 */}
        <Txt size={13} align="center">{open ? '30회 / 1세트' : '준비 중'}</Txt>
        <Txt size={13} align="center">{card.part}</Txt>
      </View>
      {(on || !open) && (
        <View style={{ position: 'absolute', right: 12, top: 12, width: 30, height: 30, borderRadius: 999, backgroundColor: on ? colors.accent : '#D1D1D6', alignItems: 'center', justifyContent: 'center' }}>
          {on ? <Icon d={ICON.check} size={15} color="#000000" /> : <Icon d={LOCK} size={14} color="#3A3A3C" />}
        </View>
      )}
    </Tap>
  );
}

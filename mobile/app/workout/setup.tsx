// 운동 선택 (시안 'WorkoutSelectCard'). F-02·F-10 / US-01
// 운동 목록(API-018). MVP 운동은 스쿼트 1종이라 나머지 카드는 잠금으로 보여 주고 고를 수 없다 (mvp-scope.md 제외 표).
// 다음: 튜토리얼 → 목표 설정 → 카메라 동의 → 촬영 안내 → 카메라
// 2026-12-06: 분야 탭을 참고 이미지 5처럼 라임 알약으로 바꿈.
import { useMemo, useRef, useState } from 'react';
import { ScrollView, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';
import { game } from '../../src/auth/session';
import { useLoad } from '../../src/game/useLoad';
import { TabBar, TAB_SPACE } from '../../src/ui/TabBar';
import { BackButton, ErrorState, ICON, IMG, Icon, Img, Loading, PrimaryButton, Screen, Tap, Txt, colors } from '../../src/ui/kit';

const LOCK = 'M12 2a6 6 0 0 1 5.996 5.775L18 8h1a2 2 0 0 1 1.995 1.85L21 10v10a2 2 0 0 1-1.85 1.995L19 22H5a2 2 0 0 1-1.995-1.85L3 20V10a2 2 0 0 1 1.85-1.995L5 8h1a6 6 0 0 1 6-6m7 8H5v10h14zm-7 2a2 2 0 0 1 1.134 3.647l-.134.085V17a1 1 0 0 1-1.993.117L11 17v-1.268A2 2 0 0 1 12 12m0-8a4 4 0 0 0-4 4h8a4 4 0 0 0-4-4';
const BARS = 'M20 4a1 1 0 0 1 1 1v14a1 1 0 1 1-2 0V5a1 1 0 0 1 1-1m-4 3a1 1 0 0 1 1 1v11a1 1 0 1 1-2 0V8a1 1 0 0 1 1-1m-4 3a1 1 0 0 1 1 1v8a1 1 0 1 1-2 0v-8a1 1 0 0 1 1-1m-4 3a1 1 0 0 1 1 1v5a1 1 0 1 1-2 0v-5a1 1 0 0 1 1-1m-4 3a1 1 0 0 1 1 1v2a1 1 0 1 1-2 0v-2a1 1 0 0 1 1-1';

type Group = 'LOWER' | 'UPPER' | 'CORE';
type Card = { key: string; name: string; img: keyof typeof IMG; part: string; code: string | null };

const TABS: { id: Group; label: string }[] = [
  { id: 'LOWER', label: '하체 운동' }, { id: 'UPPER', label: '상체 운동' }, { id: 'CORE', label: '코어 운동' },
];
const CARD_W = 216;
const GAP = 18;
const START: Record<Group, number> = { LOWER: 1, UPPER: 0, CORE: 0 };

export default function WorkoutSelectCard() {
  const { width } = useWindowDimensions();
  const [group, setGroup] = useState<Group>('LOWER');
  const [index, setIndex] = useState(START.LOWER);
  const scroller = useRef<ScrollViewInstance>(null);
  const { data, error, errorKind, loading, reload } = useLoad(() => game.exercises(), [], { key: 'exercises' });

  const squat = data?.items.find((e) => e.code === 'SQUAT') ?? null;
  // 잠금 카드는 이름·부위만 실제 값. 난이도·목표 값은 정해지지 않아 시안 자리 표시 그대로 둔다.
  const cards = useMemo<Card[]>(() => ({
    LOWER: [
      { key: 'lunge', name: '런지', img: 'legs_back_v2', part: '단련 부위 · 허벅지', code: null },
      { key: 'squat', name: '스쿼트', img: 'legs_front_v2', part: '단련 부위 · 허벅지 앞', code: squat ? squat.code : null },
      { key: 'rope', name: '줄넘기', img: 'calves_back', part: '단련 부위 · 종아리', code: null },
    ],
    UPPER: [{ key: 'pushup', name: '푸시업', img: 'g_upper', part: '단련 부위 · [부위]', code: null }], // TODO: 값 미정
    CORE: [{ key: 'plank', name: '플랭크', img: 'g_core', part: '단련 부위 · [부위]', code: null }], // TODO: 값 미정
  } as Record<Group, Card[]>)[group], [group, squat]);

  // 시안은 가운데 카드가 화면 가운데보다 12px 왼쪽 (left -159 + 234 = 75)
  const side = Math.max(16, (width - CARD_W) / 2 - 12);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIndex(Math.max(0, Math.min(cards.length - 1, Math.round(e.nativeEvent.contentOffset.x / (CARD_W + GAP)))));
  };
  const pickTab = (g: Group) => { setGroup(g); setIndex(START[g]); };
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
        onLayout={() => scroller.current?.scrollTo({ x: START[group] * (CARD_W + GAP), animated: false })}
        onMomentumScrollEnd={onScroll}
        contentContainerStyle={{ paddingHorizontal: side, gap: GAP }}
        style={{ position: 'absolute', left: 0, right: 0, top: 268, height: 404 }}
      >
        {cards.map((c) => <ExerciseCard key={c.key} card={c} />)}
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
          label="튜토리얼로 넘어가기" to="Tutorial" params={squat ? { exerciseCode: squat.code } : undefined}
          disabled={!squat} style={{ alignSelf: 'center' }}
        />
      </View>
      <TabBar active="workout" />
    </Screen>
  );
}

function ExerciseCard({ card }: { card: Card }) {
  const on = card.code != null;
  return (
    <View
      accessible accessibilityLabel={on ? `${card.name}, 선택됨` : `${card.name}, 준비 중`} accessibilityState={{ selected: on, disabled: !on }}
      style={{ width: CARD_W, height: 404, borderRadius: 26, borderWidth: 2, borderColor: on ? colors.accent : colors.borderStrong, overflow: 'hidden', backgroundColor: '#000000', opacity: on ? 1 : 0.6 }}
    >
      <View style={{ height: 248, alignItems: 'center', justifyContent: 'center', paddingBottom: 10 }}>
        <Img src={card.img} style={{ height: 220, width: 120 }} />
      </View>
      <View style={{ flexGrow: 1, marginTop: -14, borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: '#000000', paddingTop: 16, paddingHorizontal: 12, paddingBottom: 14, alignItems: 'center', gap: 8 }}>
        <Txt face="display" size={17} align="center">{card.name}</Txt>
        {/* 난이도 칩 TODO: 값 미정 */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 24, paddingHorizontal: 10, borderRadius: 999, backgroundColor: colors.surface2 }}>
          <Icon d={BARS} size={14} color={colors.accent} />
          <Txt size={13}>난이도 [미정]</Txt>
        </View>
        {/* 스쿼트 기본 목표는 30회 × 1세트 (user-flows 1단계). 잠금 카드는 값 미정 TODO: 값 미정 */}
        <Txt size={13} align="center">{on ? '30회 / 1세트' : '[횟수] / [세트]'}</Txt>
        <Txt size={13} align="center">{card.part}</Txt>
      </View>
      <View style={{ position: 'absolute', right: 12, top: 12, width: 30, height: 30, borderRadius: 999, backgroundColor: on ? colors.accent : '#D1D1D6', alignItems: 'center', justifyContent: 'center' }}>
        {on ? <Icon d={ICON.check} size={15} color="#000000" /> : <Icon d={LOCK} size={14} color="#3A3A3C" />}
      </View>
    </View>
  );
}

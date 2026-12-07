// 몸 지도 (시안 'BodyMap', 부위 상세는 같은 화면의 두 번째 단계 'BodyDetail'). 결과 카드의 '몸 지도로 보기'에서 들어온다. F-06 / US-05
// 결과(API-047)의 인정 횟수와 일일 상한(API-019)만 숫자로 쓴다. 그림은 운동이 쓰는 부위를 보여 주는 보조 그림이고,
// 회복률·피로도 %는 계산하지 않는다 (DESIGN.md 1절 '실루엣과 선택 UI').
// 앞·뒤 몸 지도와 하체 확대 그림은 허벅지 앞·엉덩이용이라 스쿼트·런지만 쓴다. 나머지 운동은 부위 그룹 그림과
// 카탈로그의 부위 이름만 보여 준다 (운동별 몸 그림이 없음, 2026-12-07).
import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ErrorState, Icon, Img, Loading, Screen, Tap, Txt, colors, useGo } from '../../../src/ui/kit';
import { BackTap } from '../../../src/submission/design';
import { game } from '../../../src/auth/session';
import { exerciseName } from '../../../src/game/rules';
import { useLoad } from '../../../src/game/useLoad';
import { CATEGORY_LABEL, findExercise } from '../../../src/workout/catalog';

const MAP_EXERCISES = ['SQUAT', 'LUNGE'];
const GROUP_IMG = { LOWER: 'g_lower', UPPER: 'g_upper', CORE: 'g_core', CARDIO: 'g_cardio' } as const;

type Side = 'front' | 'back';
type Part = 'QUAD' | 'GLUTE';

const ROTATE = 'M2 12.08c-.006-.862.91-1.356 1.618-.975l.095.058 2.678 1.804c.972.655.377 2.143-.734 2.007l-.117-.02-1.063-.234a8.002 8.002 0 0 0 14.804.605 1 1 0 0 1 1.82.828c-1.987 4.37-6.896 6.793-11.687 5.509A10.003 10.003 0 0 1 2 12.08m.903-4.228C4.89 3.482 9.799 1.06 14.59 2.343a10.002 10.002 0 0 1 7.414 9.581c.007.863-.91 1.358-1.617.976l-.096-.058-2.678-1.804c-.972-.655-.377-2.143.734-2.007l.117.02 1.063.234A8.002 8.002 0 0 0 4.723 8.68a1 1 0 1 1-1.82-.828';

// 그림(left 45, top 196, 300×500) 위 빛나는 점의 왼쪽 위 좌표. 앞은 시안 값, 뒤는 예전 화면의 그림 기준 좌표를 옮김
const SPOTS: Record<Side, { part: Part; label: string; points: [number, number][] }> = {
  front: { part: 'QUAD', label: '허벅지 앞', points: [[152, 496], [201, 496]] },
  back: { part: 'GLUTE', label: '엉덩이', points: [[158, 442], [197, 442]] },
};
const MUSCLES: { part: Part | 'HAM'; label: string; role: string; dot: string }[] = [
  { part: 'QUAD', label: '허벅지 앞', role: '주력', dot: colors.accent },
  { part: 'GLUTE', label: '엉덩이', role: '주력', dot: colors.accentDark },
  { part: 'HAM', label: '허벅지 뒤', role: '보조', dot: colors.textDisabled },
];

/** 빛나는 점 (36 원 + 흰 10 점). 누르는 자리는 44×44. */
function Spot({ left, top, label, onPress }: { left: number; top: number; label: string; onPress: () => void }) {
  return (
    <Tap label={label} onPress={onPress} style={{ position: 'absolute', left: left - 4, top: top - 4, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 36, height: 36, borderRadius: 999, backgroundColor: 'rgba(185, 253, 80, 0.28)', alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 10, height: 10, borderRadius: 999, backgroundColor: '#FFFFFF' }} />
      </View>
    </Tap>
  );
}

export default function BodyMap() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const go = useGo();
  const [side, setSide] = useState<Side>('front');
  const [detail, setDetail] = useState<Part | null>(null);
  const { data, error, errorKind, loading, reload } = useLoad(async () => {
    const [result, caps] = await Promise.all([game.result(id), game.dailyCaps().catch(() => null)]);
    return { card: result.card, cap: caps?.items.find((c) => c.exerciseCode === result.card.exerciseCode) ?? null };
  }, [id]);

  // 결과 카드로 돌아가기 (이전 화면이 없으면 결과 카드로 바꿔 연다)
  const back = () => (router.canGoBack() ? router.back() : go('ResultCard', { id }, { replace: true }));

  if (!data) return <Screen>
    <View style={{ flex: 1, paddingTop: 104, paddingBottom: 48 }}>
      {loading ? <Loading /> : <ErrorState message={error ?? '결과를 불러오지 못했어요'} kind={errorKind} onRetry={reload} />}
    </View>
    <BackTap onPress={back} />
  </Screen>;
  const { card, cap } = data;
  const ex = findExercise(card.exerciseCode);

  // ── 몸 지도 그림이 없는 운동: 부위 그룹 그림 + 부위 이름 ──
  if (!MAP_EXERCISES.includes(card.exerciseCode)) {
    const group = ex ? CATEGORY_LABEL[ex.category] : '운동';
    return (
      <Screen>
        <BackTap onPress={back} label="결과 카드로 돌아가기" />
        <View style={{ position: 'absolute', left: 0, right: 0, top: 92, alignItems: 'center', gap: 8 }}>
          <Txt face="display" size={24} align="center" accessibilityRole="header" style={{ lineHeight: 31.2 }}>이번 운동으로{'\n'}단련한 부위</Txt>
          <Txt size={14} color={colors.textSecondary} align="center">{exerciseName(card.exerciseCode)} {card.countedReps}회</Txt>
        </View>
        <View style={{ position: 'absolute', left: 0, right: 0, top: 200, alignItems: 'center', gap: 20 }}>
          <View accessible accessibilityLabel={`${group} 운동 그림`} style={{ width: 260, height: 260, borderRadius: 22, overflow: 'hidden', backgroundColor: '#000000' }}>
            <Img src={GROUP_IMG[ex?.category ?? 'LOWER']} fit="cover" style={{ width: 260, height: 260 }} />
          </View>
          <View accessible accessibilityLabel={`${group}, ${ex?.part ?? ''}`} style={{ paddingVertical: 14, paddingHorizontal: 24, borderRadius: 999, borderWidth: 1.5, borderColor: colors.accent, backgroundColor: colors.surface, alignItems: 'center', gap: 2 }}>
            <Txt w={600} size={13} color={colors.textSecondary}>{group}</Txt>
            <Txt face="display" size={20}>{ex?.part ?? exerciseName(card.exerciseCode)}</Txt>
          </View>
        </View>
        <View style={{ position: 'absolute', left: 20, right: 20, bottom: 40, gap: 16 }}>
          {cap ? <View style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Txt w={600} size={13} color={colors.textSecondary}>오늘 {cap.reserved}회</Txt>
              <Txt w={600} size={13} color={colors.textSecondary}>상한 {cap.cap}회</Txt>
            </View>
            <View accessible accessibilityLabel={`오늘 ${cap.reserved}회, 상한 ${cap.cap}회`} style={{ height: 8, borderRadius: 999, backgroundColor: colors.surface2 }}>
              <View style={{ width: `${Math.round(Math.min(1, cap.cap > 0 ? cap.reserved / cap.cap : 0) * 100)}%`, height: '100%', borderRadius: 999, backgroundColor: colors.accent }} />
            </View>
          </View> : null}
          <Tap label="결과 카드로" onPress={back} style={{ height: 52, borderRadius: 999, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Txt w={700} size={15} color={colors.onAccent}>결과 카드로</Txt>
          </Tap>
        </View>
      </Screen>
    );
  }

  // ── 부위 상세 (시안 BodyDetail) ──
  if (detail) {
    const ratio = cap && cap.cap > 0 ? Math.min(1, cap.reserved / cap.cap) : 0;
    const pctText = `${Math.round(ratio * 100)}%` as const;
    return (
      <Screen>
        {/* 시안: object-fit cover, object-position left top (이미지 비율이 상자와 거의 같아 잘림 없음) */}
        <View accessible accessibilityLabel="하체 확대: 허벅지 앞과 엉덩이는 초록, 허벅지 뒤는 진한 초록" style={{ position: 'absolute', left: 150, top: 96, width: 340, height: 534 }}>
          <Img src="legs_zoom" fit="cover" style={{ width: 340, height: 534 }} />
        </View>
        <BackTap onPress={() => setDetail(null)} label="몸 지도로 돌아가기" />

        <View style={{ position: 'absolute', left: 28, top: 120, width: 230, gap: 8 }}>
          <Txt size={14} color={colors.textSecondary}>하체 · {exerciseName(card.exerciseCode)} {card.countedReps}회</Txt>
          <Txt face="display" size={24} accessibilityRole="header" style={{ lineHeight: 31.2 }}>{'이번 운동에서\n많이 쓴 근육'}</Txt>
        </View>

        <View style={{ position: 'absolute', left: 20, top: 300, width: 220, gap: 14 }}>
          {MUSCLES.map((m) => {
            const on = m.part === detail;
            return (
              <View key={m.part} accessible accessibilityLabel={`${m.label} ${m.role}`}
                style={{ height: 76, paddingHorizontal: 22, borderRadius: 999, backgroundColor: on ? colors.surface : colors.surface2, borderWidth: 1.5, borderColor: on ? colors.accent : 'transparent', flexDirection: 'row', alignItems: 'center', gap: 18 }}>
                <View style={{ width: 18, height: 18, borderRadius: 999, backgroundColor: m.dot }} />
                <View>
                  <Txt w={600} size={13} color={colors.textSecondary}>{m.label}</Txt>
                  <Txt face="display" size={20} lh={1.15} color={on ? colors.text : colors.textSecondary}>{m.role}</Txt>
                </View>
              </View>
            );
          })}
        </View>

        {/* 아래 시트: 오늘 하체 운동량 */}
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 156, paddingTop: 24, paddingHorizontal: 20, paddingBottom: 28, borderTopLeftRadius: 16, borderTopRightRadius: 28, backgroundColor: colors.surface2, gap: 16 }}>
          <Txt w={600} size={16} align="center">오늘 {exerciseName(card.exerciseCode)} 운동량</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <View style={{ flex: 1, gap: 8 }}>
              {cap ? <>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Txt w={600} size={13} color={colors.textSecondary}>{cap.reserved}회</Txt>
                  <Txt w={600} size={13} color={colors.textSecondary}>상한 {cap.cap}회</Txt>
                </View>
                <View accessible accessibilityLabel={`오늘 ${cap.reserved}회, 상한 ${cap.cap}회`} style={{ height: 8, borderRadius: 999, backgroundColor: colors.surface2 }}>
                  <View style={{ width: pctText, height: '100%', borderRadius: 999, backgroundColor: colors.accent }} />
                  <View style={{ position: 'absolute', left: pctText, top: '50%', width: 22, height: 22, marginLeft: -11, marginTop: -11, borderRadius: 999, backgroundColor: '#FFFFFF' }} />
                </View>
              </> : <Txt w={600} size={13} color={colors.textSecondary}>이번 운동 {card.countedReps}회</Txt>}
            </View>
            {/* 시안: justify-content가 없어 글자가 왼쪽에 붙음 */}
            <Tap label="결과 카드로" onPress={back} style={{ width: 220, height: 48, paddingHorizontal: 16, borderRadius: 999, backgroundColor: colors.accent, flexDirection: 'row', alignItems: 'center' }}>
              <Txt w={700} size={15} color={colors.onAccent}>결과 카드로</Txt>
            </Tap>
          </View>
        </View>
      </Screen>
    );
  }

  // ── 몸 지도 (시안 BodyMap) ──
  const spot = SPOTS[side];
  return (
    <Screen>
      <BackTap onPress={back} label="결과 카드로 돌아가기" />
      <View style={{ position: 'absolute', left: 0, right: 0, top: 92, alignItems: 'center', gap: 8 }}>
        <Txt face="display" size={24} align="center" accessibilityRole="header" style={{ lineHeight: 31.2 }}>이번 운동으로{'\n'}단련한 부위</Txt>
        <Txt size={14} lh={1.5} color={colors.textSecondary} align="center">빛나는 부위를 누르면{'\n'}어떤 근육을 썼는지 볼 수 있습니다</Txt>
      </View>

      <View accessible
        accessibilityLabel={side === 'front' ? '앞모습 근육 지도: 허벅지 앞이 초록으로 강조됨' : '뒷모습 근육 지도: 엉덩이는 초록, 허벅지 뒤는 진한 초록으로 강조됨'}
        style={{ position: 'absolute', left: 45, top: 196, width: 300, height: 500 }}>
        <Img src={side === 'front' ? 'body_front' : 'body_back'} style={{ width: 300, height: 500 }} />
      </View>
      {spot.points.map(([left, top]) => (
        <Spot key={`${side}-${left}`} left={left} top={top} label={`${spot.label} 자세히 보기`} onPress={() => setDetail(spot.part)} />
      ))}

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 40, alignItems: 'center' }}>
        <Tap label={side === 'front' ? '뒷모습으로 돌려 보기' : '앞모습으로 돌려 보기'} onPress={() => setSide(side === 'front' ? 'back' : 'front')}
          style={{ paddingVertical: 8, paddingHorizontal: 16, alignItems: 'center', gap: 8 }}>
          <Icon d={ROTATE} size={22} color={colors.textSecondary} />
          <Txt w={600} size={14}>앞 · 뒤 돌려 보기</Txt>
        </Tap>
      </View>
    </Screen>
  );
}

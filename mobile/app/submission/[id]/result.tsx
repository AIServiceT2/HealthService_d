// 결과 카드·서사·교정 코멘트 (시안 'ResultCard', 상한 초과는 'StateDailyCap'). F-05·F-06·F-13 / US-04·05
// API-047. 수치는 결과 카드에만 두고, AI 글(L3 전투 이야기·L4 다음에 고칠 점)은 아래 카드로 영역을 나눈다.
// 몸 그림은 이번 운동 부위를 보여 주는 보조 그림이다. 회복률·피로도 %는 계산하지 않는다 (DESIGN.md 1절).
// 사용자 요청(2026-11-24): 아래 '홈으로' 버튼 대신 왼쪽 위 뒤로가기. 제목은 다른 화면(레이드 결과 등)처럼 가운데 위 막대에 둔다.
// 2026-12-07: 뒤로가기는 보상 미리보기로 돌아가 홈으로 갈 길이 없다는 문의가 있어 아래 '홈으로'를 다시 둔다 (뒤로가기는 유지).
import { ScrollView, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import Svg, { Circle, Rect } from 'react-native-svg';
import { game } from '../../../src/auth/session';
import { BackButton, ErrorState, Loading, PrimaryButton, Screen, Tap, Txt, colors } from '../../../src/ui/kit';
import { DailyCapBody, StatGrid } from '../../../src/submission/design';
import { exerciseName, shortTime, skillName } from '../../../src/game/rules';
import { useLoad } from '../../../src/game/useLoad';

const PROTECT_MS = 24 * 60 * 60 * 1000;

// 이번 운동 부위 몸 그림 (시안 svg viewBox 0 0 120 240, 하체만 라임)
function MiniBody() {
  return (
    <Svg width={86} height={172} viewBox="0 0 120 240" accessibilityLabel="이번 운동 부위: 하체">
      <Circle cx={60} cy={22} r={16} fill="#808080" />
      <Rect x={40} y={42} width={40} height={66} rx={14} fill="#808080" />
      <Rect x={44} y={110} width={32} height={30} rx={8} fill="#808080" />
      <Rect x={18} y={48} width={16} height={70} rx={8} fill="#808080" />
      <Rect x={86} y={48} width={16} height={70} rx={8} fill="#808080" />
      <Rect x={42} y={142} width={16} height={86} rx={8} fill={colors.accent} />
      <Rect x={62} y={142} width={16} height={86} rx={8} fill={colors.accent} />
      <Circle cx={50} cy={172} r={14} fill={colors.accent} opacity={0.25} />
      <Circle cx={50} cy={172} r={5} fill="#FFFFFF" />
      <Circle cx={70} cy={196} r={14} fill={colors.accent} opacity={0.25} />
      <Circle cx={70} cy={196} r={5} fill="#FFFFFF" />
    </Svg>
  );
}

function Dot({ color }: { color: string }) {
  return <View style={{ width: 12, height: 12, borderRadius: 999, backgroundColor: color }} />;
}

function EmptyPart({ label }: { label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: colors.surface2 }}>
      <Dot color={colors.textDisabled} />
      <Txt size={13} color={colors.textSecondary}>{label}</Txt>
    </View>
  );
}

/** 위 막대: 뒤로가기(left 20, top 48) + 가운데 제목 (시안 GuildRaidSuccess '레이드 결과'와 같은 높이: 17 Bold, top 60). */
function TopBar() {
  return <>
    <Txt w={700} size={17} align="center" accessibilityRole="header" style={{ position: 'absolute', left: 72, right: 72, top: 60 }}>전투 결과</Txt>
    {/* 이전 화면으로, 이전 화면이 없으면(딥링크 등) 홈으로 */}
    <BackButton fallback="Home" />
  </>;
}

// 위 막대 아래 내용 시작 (뒤로가기 48 + 44 + 12)
const CONTENT_TOP = 104;

export default function ResultScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, errorKind, loading, reload } = useLoad(async () => {
    const [result, caps, target] = await Promise.all([
      game.result(id), game.dailyCaps().catch(() => null), game.submissionTarget(id).catch(() => null),
    ]);
    return { result, caps, target };
  }, [id]);

  if (!data) return <Screen>
    <View style={{ flex: 1, paddingTop: CONTENT_TOP, paddingBottom: 48 }}>
      {loading ? <Loading label="결과를 불러오는 중" /> : <ErrorState message={error ?? '결과를 불러오지 못했어요'} kind={errorKind} onRetry={reload} />}
    </View>
    <TopBar />
  </Screen>;

  const { card, narrative, formComment } = data.result;
  const locked = card.drops.filter((d) => d.status === 'LOCKED').length;
  const releaseAt = new Date(new Date(card.rewardedAt).getTime() + PROTECT_MS).toISOString();
  const protecting = Date.now() < new Date(releaseAt).getTime();
  const overCap = card.dailyCapExceeded || card.hitCount === 0;
  const cap = data.caps?.items.find((c) => c.exerciseCode === card.exerciseCode);

  // 일일 상한 초과로 타격 0: 리플레이 없이 '일일 상한 초과' 카드 (backlog US-05)
  if (overCap) return <Screen>
    <DailyCapBody
      reps={card.countedReps}
      chip={cap ? `오늘 보상 ${cap.reserved} / ${cap.cap}회` : null}
      primary={{ label: '홈으로', to: 'Home', replace: true }}
    />
  </Screen>;

  return (
    <Screen>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingTop: CONTENT_TOP, paddingBottom: 48, paddingHorizontal: 20, gap: 12 }}>
        {/* 타격 수 */}
        <View accessible accessibilityLabel={`${skillName(card.exerciseCode)} ${card.hitCount}타, ${exerciseName(card.exerciseCode)} ${card.countedReps}회 인정`}
          style={{ paddingVertical: 16, paddingHorizontal: 20, borderRadius: 16, backgroundColor: colors.accent, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <View style={{ gap: 2 }}>
            <Txt w={600} size={13} color={colors.onAccent}>{skillName(card.exerciseCode)}</Txt>
            <Txt face="display" size={38} lh={1} color={colors.onAccent}>{card.hitCount}타</Txt>
          </View>
          <Txt w={600} size={13} color={colors.onAccent}>{exerciseName(card.exerciseCode)} {card.countedReps}회 인정</Txt>
        </View>

        {/* 이번 운동 부위 */}
        <View style={{ padding: 16, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <MiniBody />
          <View style={{ flex: 1, gap: 8 }}>
            <Txt size={13} color={colors.textSecondary}>이번 운동 부위</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 999, backgroundColor: colors.surface2 }}>
              <Dot color={colors.accent} />
              <View>
                <Txt w={600} size={13} color={colors.textSecondary}>하체</Txt>
                <Txt w={600} size={22} style={{ lineHeight: 24.2 }}>{card.countedReps}회</Txt>
              </View>
            </View>
            <EmptyPart label="코어 · 이번엔 없음" />
            <EmptyPart label="상체 · 이번엔 없음" />
            <Tap to="BodyMap" params={{ id }} label="몸 지도로 보기" style={{ alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' }}>
              <Txt w={600} size={13} color={colors.accent}>몸 지도로 보기 →</Txt>
            </Tap>
          </View>
        </View>

        <StatGrid pv={12} gap={4} items={[
          { label: '경험치', value: `+${card.exp}` },
          // 공략 대상의 적 이름 (GET /submissions/{id}/target). 대상을 고르지 않았으면 '피해'
          { label: data.target ? `${data.target.enemyName} 피해` : '피해', value: String(card.totalDamage) },
          { label: '보상 상자', value: `${card.drops.length}개`, note: locked > 0 ? '잠김' : undefined },
        ]} />

        {/* 전투 이야기(L3) · 다음에 고칠 점(L4) */}
        <View style={{ paddingVertical: 16, paddingHorizontal: 18, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 10 }}>
          <Txt w={600} size={13} color={colors.accent}>전투 이야기</Txt>
          <Txt size={14} style={{ lineHeight: 21.7 }}>{narrative.text}</Txt>
          <View style={{ height: 1, backgroundColor: colors.surface2 }} />
          <Txt w={600} size={13} color={colors.accent}>다음에 고칠 점</Txt>
          <Txt size={14} style={{ lineHeight: 21.7 }}>{formComment.text}</Txt>
        </View>

        {protecting && <Txt size={13} color={colors.textSecondary}>
          얻은 아이템과 하체 경험치는 24시간 뒤 확정됩니다 ({shortTime(releaseAt)})
        </Txt>}

        <PrimaryButton label="홈으로" to="Home" replace style={{ marginTop: 'auto', alignSelf: 'center' }} />
        <Tap label="리플레이 다시 보기" to="Replay" params={{ id }} replace style={{ alignSelf: 'center', minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' }}>
          <Txt w={600} size={14} color={colors.textSecondary}>리플레이 다시 보기</Txt>
        </Tap>
      </ScrollView>
      <TopBar />
    </Screen>
  );
}
